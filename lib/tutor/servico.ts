import type { User } from "../auth/types";
import { buscarTrechos, type Achado } from "../conhecimento/busca";
import { carregarDocumentos, trechosDoModulo } from "../conhecimento/documentos";
import type { Documento, Trecho } from "../conhecimento/tipos";
import { obterModulo } from "../training/content";
import { trilhaDoAluno } from "../training/service";
import { lerConfigClaude, perguntarAoClaude, type ConfigClaude, type FalhaClaude } from "./claude";
import { historicoRecente, limitesDoAmbiente, registrarInteracao, verificarLimites, type LimitesIA } from "./limites";

export interface FonteExibida {
  titulo: string;
  detalhe: string;
}

export interface RespostaTutor {
  texto: string;
  fontes: FonteExibida[];
  modo: "claude" | "material";
}

export interface Dependencias {
  config?: ConfigClaude | null;
  fetch?: typeof fetch;
  limites?: LimitesIA;
  agora?: Date;
  documentos?: { doc: Documento; trechos: Trecho[] }[];
  esperar?: (ms: number) => Promise<void>;
}

const NAO_ENCONTREI =
  "Não encontrei esse assunto no material aprovado dos módulos que você já liberou nem nos documentos da sua empresa. Tente reformular a pergunta com outras palavras. Se for algo importante para o seu trabalho, leve a dúvida ao seu gestor ou ao responsável pelo treinamento.";

const AVISOS: Record<FalhaClaude, string> = {
  chave: "A assistente de IA está indisponível no momento.",
  "limite-gastos": "A assistente de IA está indisponível no momento.",
  "muito-movimento": "A assistente de IA está com muito movimento agora.",
  indisponivel: "A assistente de IA não respondeu agora.",
  "resposta-invalida": "A assistente de IA não conseguiu responder agora.",
};

// O que o aluno PODE consultar: aulas dos módulos que já liberou + documentos globais
// + documentos da PRÓPRIA empresa. Documento de outra empresa nunca entra.
export function trechosVisiveis(user: User, documentos = carregarDocumentos()): Trecho[] {
  const modulos = trilhaDoAluno(user)
    .filter((t) => t.status !== "bloqueado")
    .flatMap((t) => {
      const m = obterModulo(t.id);
      return m ? trechosDoModulo(m) : [];
    });
  const docs = documentos
    .filter(({ doc }) => doc.escopo === "global" || (user.companyId !== null && doc.escopo === user.companyId))
    .flatMap(({ trechos }) => trechos);
  return [...modulos, ...docs];
}

function exibir(trechos: Trecho[]): FonteExibida[] {
  const vistos = new Set<string>();
  const fontes: FonteExibida[] = [];
  for (const t of trechos) {
    const chave = `${t.titulo}|${t.detalhe}`;
    if (!vistos.has(chave)) {
      vistos.add(chave);
      fontes.push({ titulo: t.titulo, detalhe: t.detalhe });
    }
  }
  return fontes;
}

function respostaLocal(achados: Achado[], aviso?: string): RespostaTutor {
  const topo = achados[0].trecho;
  const corpo = `Segundo o material aprovado (${topo.titulo}, ${topo.detalhe}):\n\n${topo.texto}`;
  return { texto: aviso ? `${aviso} Mostrando o trecho mais próximo do material:\n\n${corpo}` : corpo, fontes: exibir([topo]), modo: "material" };
}

export async function responderPergunta(user: User, perguntaBruta: string, deps: Dependencias = {}): Promise<RespostaTutor> {
  const pergunta = perguntaBruta.replace(/\s+/g, " ").trim().slice(0, 500);
  const base = { userId: user.id, companyId: user.companyId, pergunta };
  const agora = deps.agora ?? new Date();

  if (!pergunta) return { texto: "Pode repetir a sua pergunta?", fontes: [], modo: "material" };

  const achados = buscarTrechos(trechosVisiveis(user, deps.documentos), pergunta, 5);
  // Sem fonte relevante a IA nem é chamada: economiza dinheiro e impede resposta "de memória".
  if (achados.length === 0) {
    registrarInteracao({ ...base, modo: "material", resposta: NAO_ENCONTREI, ok: true, motivo: "sem-fontes" }, agora);
    return { texto: NAO_ENCONTREI, fontes: [], modo: "material" };
  }

  const cfg = deps.config === undefined ? lerConfigClaude() : deps.config;
  if (!cfg) {
    const r = respostaLocal(achados);
    registrarInteracao({ ...base, modo: "material", resposta: r.texto, fontes: achados.slice(0, 1).map((a) => a.trecho.id), ok: true }, agora);
    return r;
  }

  const lim = verificarLimites(user, deps.limites ?? limitesDoAmbiente(), agora);
  if (!lim.ok) {
    const aviso =
      lim.motivo === "dia"
        ? "Você atingiu o limite de perguntas à assistente de IA por hoje."
        : "A sua empresa atingiu o limite mensal de perguntas à assistente de IA.";
    const r = respostaLocal(achados, aviso);
    registrarInteracao({ ...base, modo: "material", resposta: r.texto, ok: true, motivo: `limite-${lim.motivo}` }, agora);
    return r;
  }

  const trechos = achados.map((a) => a.trecho);
  const r = await perguntarAoClaude(
    cfg,
    { pergunta, trechos, historico: historicoRecente(user.id, 3, agora) },
    deps.fetch,
    deps.esperar
  );

  if (!r.ok) {
    if (r.motivo === "chave" || r.motivo === "limite-gastos") {
      console.error(`[ia] ATENÇÃO: ${r.motivo} (${r.detalhe}). Confira a chave e o limite de gastos no Console da Anthropic.`);
    } else {
      console.warn(`[ia] falha ${r.motivo}: ${r.detalhe}`);
    }
    const local = respostaLocal(achados, AVISOS[r.motivo]);
    registrarInteracao({ ...base, modo: "material", modelo: cfg.modelo, resposta: local.texto, ok: false, motivo: r.motivo }, agora);
    return local;
  }

  const citados = r.fontes.map((id) => trechos.find((t) => t.id === id)).filter((t): t is Trecho => Boolean(t));
  let texto = r.texto;
  // Resposta sem nenhuma citação (e que não diz "não encontrei") não está comprovadamente no material.
  if (citados.length === 0 && !/n[ãa]o encontrei/i.test(texto)) {
    texto += "\n\nAtenção: esta resposta não citou o material. Confirme com o seu gestor ou com o responsável pelo treinamento.";
  }

  registrarInteracao(
    { ...base, modo: "claude", modelo: r.modelo, resposta: texto, fontes: r.fontes, tokensEntrada: r.tokensEntrada, tokensSaida: r.tokensSaida, ok: true },
    agora
  );
  return { texto, fontes: exibir(citados), modo: "claude" };
}
