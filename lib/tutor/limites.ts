import { db } from "../training/db";
import type { Turno } from "./prompt";

// Controle de custo e registro das interações com a IA (auditoria).

const formato = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/Sao_Paulo",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

export const diaSP = (d: Date = new Date()): string => formato.format(d); // AAAA-MM-DD
export const mesSP = (d: Date = new Date()): string => diaSP(d).slice(0, 7); // AAAA-MM

export interface LimitesIA {
  porUsuarioDia: number;
  porEmpresaMes: number;
}

function positivo(v: string | undefined, padrao: number): number {
  const n = Number(v);
  return Number.isInteger(n) && n >= 0 ? n : padrao;
}

export function limitesDoAmbiente(env: Record<string, string | undefined> = process.env): LimitesIA {
  return { porUsuarioDia: positivo(env.IA_LIMITE_DIA, 30), porEmpresaMes: positivo(env.IA_LIMITE_MES_EMPRESA, 1500) };
}

// Só perguntas respondidas pela IA gastam cota (falhas e respostas locais não).
export function verificarLimites(
  user: { id: string; companyId: string | null },
  lim: LimitesIA,
  agora: Date = new Date()
): { ok: true } | { ok: false; motivo: "dia" | "mes" } {
  const hoje = db()
    .prepare("SELECT COUNT(*) AS c FROM ia_interacoes WHERE user_id = ? AND dia = ? AND modo = 'claude' AND ok = 1")
    .get(user.id, diaSP(agora));
  if (Number(hoje?.c ?? 0) >= lim.porUsuarioDia) return { ok: false, motivo: "dia" };

  if (user.companyId !== null) {
    const mes = db()
      .prepare("SELECT COUNT(*) AS c FROM ia_interacoes WHERE company_id = ? AND mes = ? AND modo = 'claude' AND ok = 1")
      .get(user.companyId, mesSP(agora));
    if (Number(mes?.c ?? 0) >= lim.porEmpresaMes) return { ok: false, motivo: "mes" };
  }
  return { ok: true };
}

export interface Interacao {
  userId: string;
  companyId: string | null;
  modo: "claude" | "material";
  modelo?: string;
  pergunta: string;
  resposta?: string;
  fontes?: string[];
  tokensEntrada?: number;
  tokensSaida?: number;
  ok: boolean;
  motivo?: string;
}

export function registrarInteracao(i: Interacao, agora: Date = new Date()): void {
  db()
    .prepare(
      `INSERT INTO ia_interacoes
        (user_id, company_id, criado_em, dia, mes, modo, modelo, pergunta, resposta, fontes, tokens_entrada, tokens_saida, ok, motivo)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      i.userId,
      i.companyId,
      agora.toISOString(),
      diaSP(agora),
      mesSP(agora),
      i.modo,
      i.modelo ?? null,
      i.pergunta,
      i.resposta ?? null,
      JSON.stringify(i.fontes ?? []),
      i.tokensEntrada ?? null,
      i.tokensSaida ?? null,
      i.ok ? 1 : 0,
      i.motivo ?? null
    );
}

// O histórico vem do NOSSO banco (últimas respostas da IA a este aluno), nunca do navegador:
// assim ninguém consegue forjar falas da tutora para manipular o modelo.
export function historicoRecente(userId: string, max = 3, agora: Date = new Date()): Turno[] {
  const desde = new Date(agora.getTime() - 30 * 60_000).toISOString();
  const linhas = db()
    .prepare(
      "SELECT pergunta, resposta FROM ia_interacoes WHERE user_id = ? AND modo = 'claude' AND ok = 1 AND resposta IS NOT NULL AND criado_em >= ? ORDER BY id DESC LIMIT ?"
    )
    .all(userId, desde, max);
  return linhas.reverse().map((l) => ({ pergunta: String(l.pergunta), resposta: String(l.resposta) }));
}
