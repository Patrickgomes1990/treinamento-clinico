import type { Trecho } from "../conhecimento/tipos";
import { montarMensagens, SISTEMA, type Turno } from "./prompt";

// Cliente da API de Mensagens da Anthropic, com fetch direto (sem SDK, sem dependências).

type Fetch = typeof fetch;

export interface ConfigClaude {
  chave: string;
  modelo: string;
  maxTokens: number;
  urlBase: string;
  timeoutMs: number;
}

function inteiro(v: string | undefined, padrao: number, min: number, max: number): number {
  const n = Number(v);
  return Number.isInteger(n) && n >= min && n <= max ? n : padrao;
}

// Sem chave (ou com TUTOR_MODO=material) devolve null e o sistema usa só a busca local, a custo zero.
export function lerConfigClaude(env: Record<string, string | undefined> = process.env): ConfigClaude | null {
  const chave = (env.ANTHROPIC_API_KEY ?? "").trim();
  if (!chave || env.TUTOR_MODO === "material") return null;
  return {
    chave,
    modelo: env.TUTOR_MODELO?.trim() || "claude-haiku-5-5",
    maxTokens: inteiro(env.TUTOR_MAX_TOKENS, 700, 100, 2000),
    urlBase: (env.ANTHROPIC_URL_BASE?.trim() || "https://api.anthropic.com").replace(/\/+$/, ""),
    timeoutMs: 30_000,
  };
}

export type FalhaClaude = "chave" | "limite-gastos" | "muito-movimento" | "indisponivel" | "resposta-invalida";

export type ResultadoClaude =
  | { ok: true; texto: string; fontes: string[]; modelo: string; tokensEntrada: number; tokensSaida: number }
  | { ok: false; motivo: FalhaClaude; detalhe: string };

const limpar = (s: string) => s.replace(/sk-ant-[\w-]+/g, "[chave]").slice(0, 200);

interface BlocoTexto {
  type?: string;
  text?: string;
  citations?: { source?: string }[] | null;
}

function interpretar(json: unknown, trechos: Trecho[], modelo: string): ResultadoClaude {
  const r = json as { content?: BlocoTexto[]; usage?: { input_tokens?: number; output_tokens?: number }; model?: string } | null;
  if (!r || !Array.isArray(r.content)) return { ok: false, motivo: "resposta-invalida", detalhe: "resposta sem conteúdo" };

  const blocos = r.content.filter((b) => b.type === "text" && typeof b.text === "string");
  const texto = blocos.map((b) => b.text).join("").trim();
  if (!texto) return { ok: false, motivo: "resposta-invalida", detalhe: "resposta vazia" };

  // Só aceitamos citações que apontam para trechos que NÓS enviamos (nada de fonte inventada).
  const validos = new Set(trechos.map((t) => t.id));
  const fontes: string[] = [];
  for (const b of blocos) {
    for (const c of b.citations ?? []) {
      if (typeof c.source === "string" && validos.has(c.source) && !fontes.includes(c.source)) fontes.push(c.source);
    }
  }
  return {
    ok: true,
    texto,
    fontes,
    modelo: r.model ?? modelo,
    tokensEntrada: r.usage?.input_tokens ?? 0,
    tokensSaida: r.usage?.output_tokens ?? 0,
  };
}

const ESPERAS_MS = [600, 1800]; // até 2 novas tentativas em falhas passageiras

export async function perguntarAoClaude(
  cfg: ConfigClaude,
  entrada: { pergunta: string; trechos: Trecho[]; historico: Turno[] },
  f: Fetch = fetch,
  esperar: (ms: number) => Promise<void> = (ms) => new Promise((r) => setTimeout(r, ms))
): Promise<ResultadoClaude> {
  const corpo = JSON.stringify({
    model: cfg.modelo,
    max_tokens: cfg.maxTokens,
    system: SISTEMA,
    messages: montarMensagens(entrada),
  });

  let motivo: FalhaClaude = "indisponivel";
  let detalhe = "";

  for (let tentativa = 0; tentativa <= ESPERAS_MS.length; tentativa++) {
    const ultima = tentativa === ESPERAS_MS.length;
    let res: Response;
    try {
      res = await f(`${cfg.urlBase}/v1/messages`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-api-key": cfg.chave,
          "anthropic-version": "2023-06-01",
        },
        body: corpo,
        signal: AbortSignal.timeout(cfg.timeoutMs),
      });
    } catch (e) {
      motivo = "indisponivel";
      detalhe = `rede: ${e instanceof Error ? e.name : "erro"}`;
      if (!ultima) {
        await esperar(ESPERAS_MS[tentativa]);
        continue;
      }
      break;
    }

    if (res.ok) {
      let json: unknown = null;
      try {
        json = await res.json();
      } catch {
        json = null;
      }
      return interpretar(json, entrada.trechos, cfg.modelo);
    }

    const status = res.status;
    if (status === 401 || status === 403) return { ok: false, motivo: "chave", detalhe: `HTTP ${status}` };

    if (status === 429) {
      // Com "retry-after" é excesso de requisições (vale esperar). Sem ele, o caso típico é o
      // limite de gastos da conta: repetir não adianta e o desenvolvedor precisa ser avisado.
      const seg = Number(res.headers.get("retry-after"));
      if (!res.headers.get("retry-after") || !Number.isFinite(seg)) {
        return { ok: false, motivo: "limite-gastos", detalhe: "HTTP 429 sem retry-after (provável limite de gastos)" };
      }
      if (seg > 5 || ultima) return { ok: false, motivo: "muito-movimento", detalhe: `HTTP 429, retry-after ${seg}s` };
      await esperar(seg * 1000);
      continue;
    }

    if (status >= 500 || status === 408 || status === 409) {
      motivo = "indisponivel";
      detalhe = `HTTP ${status}`;
      if (!ultima) {
        await esperar(ESPERAS_MS[tentativa]);
        continue;
      }
      break;
    }

    const texto = await res.text().catch(() => "");
    return { ok: false, motivo: "resposta-invalida", detalhe: `HTTP ${status}: ${limpar(texto)}` };
  }
  return { ok: false, motivo, detalhe };
}
