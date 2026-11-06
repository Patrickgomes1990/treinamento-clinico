import type { Modulo } from "./types";

// Busca simples por palavras no material aprovado, sem IA.
// É uma prévia do RAG: a resposta vem SÓ do conteúdo do treinamento e cita a fonte.
// Na Etapa 5 esta função é substituída por busca semântica + IA real.

const PARADAS = new Set([
  "para", "por", "com", "que", "qual", "quais", "como", "uma", "uns", "umas", "dos", "das", "nos", "nas",
  "aos", "voce", "sobre", "isso", "esse", "essa", "esta", "este", "mais", "pode", "quando", "onde", "quem",
  "sao", "ser", "tem", "fazer", "preciso", "quero", "gostaria", "explique", "explica", "fala", "falar",
]);

function normalizar(s: string): string {
  return s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

// Raiz aproximada: "consentimento" e "consentir" viram "consen".
function raizes(texto: string): string[] {
  return normalizar(texto)
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length >= 3 && !PARADAS.has(t))
    .map((t) => t.slice(0, 6));
}

export interface RespostaBusca {
  encontrou: boolean;
  resposta: string;
}

export function buscarNoMaterial(modulos: Modulo[], pergunta: string): RespostaBusca {
  const consulta = [...new Set(raizes(pergunta))];

  const secoes = modulos.flatMap((modulo) =>
    modulo.secoes.map((secao) => ({
      modulo,
      secao,
      texto: new Set(raizes(secao.texto)),
      titulo: new Set(raizes(secao.titulo)),
    }))
  );

  // Palavras raras valem mais que palavras comuns (ideia do TF-IDF):
  // "vias" aparece em poucas aulas e decide; "termo" aparece em muitas e pesa menos.
  const frequencia = new Map<string, number>();
  for (const r of consulta) {
    frequencia.set(r, secoes.filter((s) => s.texto.has(r) || s.titulo.has(r)).length);
  }

  let melhor: { pontos: number; casadas: number; item: (typeof secoes)[number] } | null = null;
  for (const item of secoes) {
    let pontos = 0;
    let casadas = 0;
    for (const r of consulta) {
      const f = frequencia.get(r) ?? 0;
      if (f === 0) continue;
      const noTexto = item.texto.has(r);
      const noTitulo = item.titulo.has(r);
      if (!noTexto && !noTitulo) continue;
      casadas += 1;
      pontos += Math.log(1 + secoes.length / f) * ((noTexto ? 1 : 0) + (noTitulo ? 1 : 0));
    }
    // Primeiro vence quem cobre mais palavras da pergunta; o peso só desempata.
    if (!melhor || casadas > melhor.casadas || (casadas === melhor.casadas && pontos > melhor.pontos)) {
      melhor = { pontos, casadas, item };
    }
  }

  const minimo = consulta.length === 1 ? 1 : 2;
  if (!melhor || melhor.casadas < minimo) {
    return {
      encontrou: false,
      resposta:
        "Não encontrei esse assunto no material aprovado dos módulos que você já liberou. Tente reformular a pergunta com outras palavras. Se for algo importante para o seu trabalho, leve a dúvida ao seu gestor ou ao responsável pelo treinamento.",
    };
  }

  const { modulo, secao } = melhor.item;
  return {
    encontrou: true,
    resposta: `Segundo o material aprovado, no Módulo ${modulo.ordem} (${modulo.titulo}), na aula "${secao.titulo}":\n\n${secao.texto}`,
  };
}
