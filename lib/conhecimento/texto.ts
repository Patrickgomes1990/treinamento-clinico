// Tratamento de texto em português para a busca: sem acentos, sem palavras comuns,
// e com uma "raiz" aproximada ("consentimento" e "consentir" viram "consen").
const PARADAS = new Set([
  "para", "por", "com", "que", "qual", "quais", "como", "uma", "uns", "umas", "dos", "das", "nos", "nas",
  "aos", "voce", "sobre", "isso", "esse", "essa", "esta", "este", "mais", "pode", "quando", "onde", "quem",
  "sao", "ser", "tem", "fazer", "preciso", "quero", "gostaria", "explique", "explica", "fala", "falar",
]);

export function normalizar(s: string): string {
  return s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

export function raizes(texto: string): string[] {
  return normalizar(texto)
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length >= 3 && !PARADAS.has(t))
    .map((t) => t.slice(0, 6));
}

// Divide em blocos de até "max" caracteres, sem cortar parágrafos (e frases, se um parágrafo for enorme).
export function agruparParagrafos(paragrafos: string[], max = 900): string[] {
  const pedacos: string[] = [];
  for (const p of paragrafos.map((x) => x.trim()).filter(Boolean)) {
    if (p.length <= max) {
      pedacos.push(p);
      continue;
    }
    let atual = "";
    for (const frase of p.split(/(?<=[.!?;])\s+/)) {
      if (atual && atual.length + 1 + frase.length > max) {
        pedacos.push(atual);
        atual = frase;
      } else atual = atual ? `${atual} ${frase}` : frase;
    }
    if (atual) pedacos.push(atual);
  }
  const blocos: string[] = [];
  let corrente = "";
  for (const p of pedacos) {
    if (corrente && corrente.length + 2 + p.length > max) {
      blocos.push(corrente);
      corrente = p;
    } else corrente = corrente ? `${corrente}\n\n${p}` : p;
  }
  if (corrente) blocos.push(corrente);
  return blocos;
}
