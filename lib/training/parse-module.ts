import type { Modulo, Questao, Secao } from "./types";

// Lê um módulo escrito em Markdown. Veja content/LEIA-ME.md para o formato.
// Se algo estiver fora do padrão, o erro diz o arquivo e o problema,
// para o autor do conteúdo corrigir sem precisar mexer em código.

function lerMetadados(md: string, arquivo: string) {
  const m = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/.exec(md.replace(/^\uFEFF/, "").trimStart());
  if (!m) throw new Error(`${arquivo}: faltou o bloco de metadados (--- ... ---) no início do arquivo.`);

  const meta: Record<string, string> = {};
  for (const linha of m[1].split(/\r?\n/)) {
    if (!linha.trim() || linha.trimStart().startsWith("#")) continue;
    const i = linha.indexOf(":");
    if (i < 0) throw new Error(`${arquivo}: linha de metadados inválida: "${linha}"`);
    meta[linha.slice(0, i).trim()] = linha.slice(i + 1).trim();
  }
  return { meta, corpo: m[2] };
}

function obrigatorio(meta: Record<string, string>, chave: string, arquivo: string): string {
  const v = meta[chave];
  if (!v) throw new Error(`${arquivo}: falta o campo "${chave}" nos metadados.`);
  return v;
}

function numero(valor: string, chave: string, arquivo: string): number {
  const n = Number(valor);
  if (!Number.isFinite(n)) throw new Error(`${arquivo}: o campo "${chave}" precisa ser um número (valor: "${valor}").`);
  return n;
}

function lerLista(linhas: string[]): string[] {
  return linhas
    .map((l) => l.trim())
    .filter((l) => l.startsWith("- "))
    .map((l) => l.slice(2).trim())
    .filter(Boolean);
}

function lerQuestao(linhas: string[], moduloId: string, n: number, arquivo: string): Questao {
  const local = `${arquivo}, questão ${n}`;
  const enunciado: string[] = [];
  const opcoes: string[] = [];
  const explicacao: string[] = [];
  let correta = -1;

  for (const bruta of linhas) {
    const l = bruta.trim();
    if (!l) continue;
    const op = /^-\s*\[( |x|X)\]\s+(.+)$/.exec(l);
    if (op) {
      if (op[1].toLowerCase() === "x") {
        if (correta !== -1) throw new Error(`${local}: mais de uma alternativa marcada como correta.`);
        correta = opcoes.length;
      }
      opcoes.push(op[2].trim());
    } else if (l.startsWith(">")) {
      explicacao.push(l.replace(/^>\s?/, ""));
    } else if (opcoes.length === 0) {
      enunciado.push(l);
    } else {
      throw new Error(`${local}: linha fora do formato: "${l}"`);
    }
  }

  if (enunciado.length === 0) throw new Error(`${local}: falta o enunciado.`);
  if (opcoes.length < 2) throw new Error(`${local}: precisa de pelo menos 2 alternativas.`);
  if (correta === -1) throw new Error(`${local}: nenhuma alternativa marcada com [x].`);
  if (explicacao.length === 0) throw new Error(`${local}: falta a explicação (linha começando com ">").`);

  return {
    id: `${moduloId}-q${n}`,
    enunciado: enunciado.join(" "),
    opcoes,
    correta,
    explicacao: explicacao.join(" "),
  };
}

export function parseModulo(markdown: string, arquivo: string): Modulo {
  const { meta, corpo: corpoBruto } = lerMetadados(markdown, arquivo);

  // Notas do autor: <!-- ... --> não aparecem para o aluno
  const pendencias: string[] = [];
  const corpo = corpoBruto.replace(/<!--([\s\S]*?)-->/g, (_, t: string) => {
    pendencias.push(t.trim().replace(/\s+/g, " "));
    return "";
  });

  const id = obrigatorio(meta, "id", arquivo);
  if (!/^[a-z0-9-]+$/.test(id)) {
    throw new Error(`${arquivo}: "id" deve ter só letras minúsculas, números e hífen (valor: "${id}").`);
  }
  const notaMinima = numero(obrigatorio(meta, "nota_minima", arquivo), "nota_minima", arquivo);
  if (notaMinima < 0 || notaMinima > 100) throw new Error(`${arquivo}: "nota_minima" deve estar entre 0 e 100.`);

  const blocos: { titulo: string; linhas: string[] }[] = [];
  for (const linha of corpo.split(/\r?\n/)) {
    const h = /^##\s+(.+?)\s*$/.exec(linha);
    if (h) blocos.push({ titulo: h[1], linhas: [] });
    else if (blocos.length > 0) blocos[blocos.length - 1].linhas.push(linha);
  }

  const objetivos: string[] = [];
  const secoes: Secao[] = [];
  const questoes: Questao[] = [];
  const fontes: string[] = [];

  for (const b of blocos) {
    const t = b.titulo;
    if (/^objetivos$/i.test(t)) {
      objetivos.push(...lerLista(b.linhas));
    } else if (/^aula\s*:/i.test(t)) {
      const titulo = t.replace(/^aula\s*:\s*/i, "").trim();
      const texto = b.linhas.join("\n").trim();
      if (!titulo || !texto) throw new Error(`${arquivo}: aula "${t}" está sem título ou sem texto.`);
      secoes.push({ titulo, texto });
    } else if (/^quest[aã]o$/i.test(t)) {
      questoes.push(lerQuestao(b.linhas, id, questoes.length + 1, arquivo));
    } else if (/^fontes$/i.test(t)) {
      fontes.push(...lerLista(b.linhas));
    } else {
      throw new Error(`${arquivo}: seção desconhecida "## ${t}". Use: Objetivos, Aula: ..., Questão, Fontes.`);
    }
  }

  if (secoes.length === 0) throw new Error(`${arquivo}: o módulo precisa de pelo menos uma "## Aula: ...".`);
  if (questoes.length === 0) throw new Error(`${arquivo}: o módulo precisa de pelo menos uma "## Questão".`);

  return {
    id,
    ordem: numero(obrigatorio(meta, "ordem", arquivo), "ordem", arquivo),
    titulo: obrigatorio(meta, "titulo", arquivo),
    nivel: obrigatorio(meta, "nivel", arquivo),
    notaMinima,
    duracaoMin: meta.duracao_min ? numero(meta.duracao_min, "duracao_min", arquivo) : 10,
    status: meta.status || "RASCUNHO",
    versao: meta.versao || "0.1",
    objetivos,
    secoes,
    questoes,
    fontes,
    pendencias,
  };
}
