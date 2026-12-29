import { raizes } from "./texto";
import type { Trecho } from "./tipos";

export interface Achado {
  trecho: Trecho;
  pontos: number;
  casadas: number;
}

// Busca BM25 (a mesma família de algoritmos dos buscadores), sem IA e sem custo.
// Vence quem cobre mais palavras da pergunta; a pontuação (palavras raras valem mais) desempata.
// Quando o acervo crescer muito, esta função é trocada por busca semântica (embeddings).
export function buscarTrechos(trechos: Trecho[], pergunta: string, k = 5): Achado[] {
  const consulta = [...new Set(raizes(pergunta))];
  if (consulta.length === 0 || trechos.length === 0) return [];

  const docs = trechos.map((t) => {
    const tokens = raizes(`${t.secao} ${t.secao} ${t.texto}`); // título pesa o dobro
    const tf = new Map<string, number>();
    for (const x of tokens) tf.set(x, (tf.get(x) ?? 0) + 1);
    return { t, tf, len: tokens.length };
  });
  const N = docs.length;
  const media = docs.reduce((s, d) => s + d.len, 0) / N || 1;
  const k1 = 1.4;
  const b = 0.75;

  const df = new Map<string, number>();
  for (const q of consulta) df.set(q, docs.filter((d) => d.tf.has(q)).length);

  const achados: Achado[] = docs.map((d) => {
    let pontos = 0;
    let casadas = 0;
    for (const q of consulta) {
      const f = d.tf.get(q) ?? 0;
      if (f === 0) continue;
      casadas += 1;
      const n = df.get(q) ?? 0;
      const idf = Math.log(1 + (N - n + 0.5) / (n + 0.5));
      pontos += (idf * (f * (k1 + 1))) / (f + k1 * (1 - b + (b * d.len) / media));
    }
    return { trecho: d.t, pontos, casadas };
  });

  const minimo = consulta.length === 1 ? 1 : 2; //Agora a prioridade será:1. Pontuação BM25. 2. Quantidade de palavras correspondentes, em caso de empate.
  return achados
    .filter((a) => a.casadas >= minimo)
    .sort((x, y) => y.pontos - x.pontos || y.casadas - x.casadas)
    .slice(0, k);
}
