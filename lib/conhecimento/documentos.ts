import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import type { Modulo } from "../training/types";
import { agruparParagrafos } from "./texto";
import type { Documento, Trecho } from "./tipos";

// Documentos oficiais e POPs em Markdown (content/documentos). Veja o LEIA-ME.md da pasta.

function lerMetadados(md: string, arquivo: string) {
  const m = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/.exec(md.replace(/^\uFEFF/, "").trimStart());
  if (!m) throw new Error(`${arquivo}: faltou o bloco de metadados (--- ... ---) no início.`);
  const meta: Record<string, string> = {};
  for (const linha of m[1].split(/\r?\n/)) {
    if (!linha.trim() || linha.trimStart().startsWith("#")) continue;
    const i = linha.indexOf(":");
    if (i < 0) throw new Error(`${arquivo}: linha de metadados inválida: "${linha}"`);
    meta[linha.slice(0, i).trim()] = linha.slice(i + 1).trim();
  }
  return { meta, corpo: m[2] };
}

export function trechosDoTexto(
  base: { id: string; titulo: string; escopo: string; origem: Trecho["origem"] },
  corpo: string,
  versao: string
): Trecho[] {
  // Marcadores de página: <!-- pagina: 3 -->. Outras notas <!-- ... --> são do autor e saem do texto.
  const partes = corpo.split(/<!--\s*pagina:\s*(\d+)\s*-->/i);
  const paginas: { pagina: number | null; texto: string }[] = [];
  if (partes.length === 1) paginas.push({ pagina: null, texto: partes[0] });
  else {
    if (partes[0].trim()) paginas.push({ pagina: null, texto: partes[0] });
    for (let i = 1; i < partes.length; i += 2) paginas.push({ pagina: Number(partes[i]), texto: partes[i + 1] ?? "" });
  }

  const trechos: Trecho[] = [];
  let secao = base.titulo;
  for (const { pagina, texto } of paginas) {
    const limpo = texto.replace(/<!--[\s\S]*?-->/g, "");
    let paragrafos: string[] = [];
    const emitir = () => {
      for (const bloco of agruparParagrafos(paragrafos)) {
        trechos.push({
          id: `${base.id}#${trechos.length + 1}`,
          origem: base.origem,
          titulo: base.titulo,
          secao,
          detalhe: `versão ${versao}${pagina !== null ? `, p. ${pagina}` : ""}`,
          texto: bloco,
          escopo: base.escopo,
        });
      }
      paragrafos = [];
    };
    for (const p of limpo.split(/\n\s*\n/)) {
      const t = p.trim();
      const h = /^#{1,4}\s+(.+?)\s*(?:\n|$)/.exec(t);
      if (h) {
        emitir();
        secao = h[1];
        const resto = t.replace(/^#{1,4}\s+.+\n?/, "").trim();
        if (resto) paragrafos.push(resto);
      } else paragrafos.push(p);
    }
    emitir();
  }
  return trechos;
}

export function parseDocumento(md: string, arquivo: string): { doc: Documento; trechos: Trecho[] } {
  const { meta, corpo } = lerMetadados(md, arquivo);
  for (const campo of ["id", "titulo", "versao", "escopo"]) {
    if (!meta[campo]) throw new Error(`${arquivo}: falta o campo "${campo}" nos metadados.`);
  }
  if (!/^[a-z0-9-]+$/.test(meta.id)) throw new Error(`${arquivo}: "id" deve ter só letras minúsculas, números e hífen.`);
  if (!/^[a-z0-9-]+$/.test(meta.escopo)) throw new Error(`${arquivo}: "escopo" deve ser "global" ou o id de uma empresa.`);

  const doc: Documento = {
    id: meta.id,
    titulo: meta.titulo,
    versao: meta.versao,
    data: meta.data ?? "",
    fonte: meta.fonte ?? "",
    escopo: meta.escopo,
    status: (meta.status ?? "RASCUNHO").toUpperCase(),
  };
  const trechos =
    doc.status === "VIGENTE"
      ? trechosDoTexto({ id: `doc:${doc.id}`, titulo: doc.titulo, escopo: doc.escopo, origem: "documento" }, corpo, doc.versao)
      : [];
  return { doc, trechos };
}

const DIR = path.join(process.cwd(), "content", "documentos");

export function carregarDocumentos(dir: string = DIR): { doc: Documento; trechos: Trecho[] }[] {
  if (!existsSync(dir)) return [];
  const itens = readdirSync(dir)
    .filter((f) => f.endsWith(".md") && f.toUpperCase() !== "LEIA-ME.MD")
    .sort()
    .map((f) => parseDocumento(readFileSync(path.join(dir, f), "utf8"), f));
  const ids = new Set<string>();
  for (const { doc } of itens) {
    if (ids.has(doc.id)) throw new Error(`Dois documentos com o mesmo id: "${doc.id}".`);
    ids.add(doc.id);
  }
  return itens;
}

// As aulas dos módulos também são fonte de consulta (e de citação).
export function trechosDoModulo(m: Modulo): Trecho[] {
  const trechos: Trecho[] = [];
  for (const s of m.secoes) {
    for (const bloco of agruparParagrafos(s.texto.split(/\n\s*\n/), 1100)) {
      trechos.push({
        id: `modulo:${m.id}#${trechos.length + 1}`,
        origem: "modulo",
        titulo: `Módulo ${m.ordem}: ${m.titulo}${m.status === "RASCUNHO" ? " (rascunho)" : ""}`,
        secao: s.titulo,
        detalhe: `aula "${s.titulo}"`,
        texto: bloco,
        escopo: "global",
      });
    }
  }
  return trechos;
}
