import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { parseModulo } from "./parse-module";
import type { Modulo, ModuloPublico } from "./types";

const DIR = path.join(process.cwd(), "content", "modulos");
let cache: Modulo[] | null = null;
const avisados = new Set<string>();

// Em desenvolvimento relê os arquivos a cada chamada (editou o .md, recarregou a página).
// Em produção mantém em memória.
export function carregarModulos(): Modulo[] {
  if (cache && process.env.NODE_ENV === "production") return cache;

  const arquivos = readdirSync(DIR)
    .filter((f) => f.endsWith(".md"))
    .sort();
  const modulos = arquivos.map((f) => parseModulo(readFileSync(path.join(DIR, f), "utf8"), f));

  const ids = new Set<string>();
  const ordens = new Set<number>();
  for (const m of modulos) {
    if (ids.has(m.id)) throw new Error(`Dois módulos com o mesmo id: "${m.id}".`);
    if (ordens.has(m.ordem)) throw new Error(`Dois módulos com a mesma ordem: ${m.ordem}.`);
    ids.add(m.id);
    ordens.add(m.ordem);
  }
  modulos.sort((a, b) => a.ordem - b.ordem);

  // Em desenvolvimento, mostra no terminal as notas do autor (<!-- ... -->) de cada módulo.
  if (process.env.NODE_ENV !== "production") {
    for (const m of modulos) {
      const chave = `${m.id}@${m.versao}`;
      if (m.pendencias.length > 0 && !avisados.has(chave)) {
        avisados.add(chave);
        console.warn(`[conteúdo] ${m.id} (v${m.versao}): ${m.pendencias.length} nota(s) do autor\n - ${m.pendencias.join("\n - ")}`);
      }
    }
  }

  cache = modulos;
  return modulos;
}

export function obterModulo(id: string): Modulo | undefined {
  return carregarModulos().find((m) => m.id === id);
}

export function paraPublico(m: Modulo): ModuloPublico {
  return {
    id: m.id,
    ordem: m.ordem,
    titulo: m.titulo,
    nivel: m.nivel,
    notaMinima: m.notaMinima,
    duracaoMin: m.duracaoMin,
    status: m.status,
    versao: m.versao,
    objetivos: m.objetivos,
    secoes: m.secoes,
    questoes: m.questoes.map((q) => ({ id: q.id, enunciado: q.enunciado, opcoes: q.opcoes })),
    fontes: m.fontes,
  };
}
