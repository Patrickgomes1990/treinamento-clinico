#!/usr/bin/env node
// Importador de PDF para a base de consulta da IA.
//
// Uso (na pasta do projeto):
//   node scripts/importar-pdf.mjs "C:\caminho\arquivo.pdf" --id lei-14874-2024 \
//        --titulo "Lei nº 14.874/2024" --versao 2024-05-28 --data 2024-05-28 \
//        --fonte "https://www.planalto.gov.br/..." --escopo global
//
// O arquivo sai em content/documentos/<id>.md com status RASCUNHO: REVISE o texto e só então
// troque para VIGENTE. Este script NÃO faz OCR (PDF escaneado, só imagem, não funciona).

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

// ====================== Funções puras (usadas também nos testes) ======================

// Junta os pedaços de texto do PDF em linhas, de cima para baixo e da esquerda para a direita.
export function agruparLinhas(itens, tolerancia = 2.5) {
  const validos = itens
    .filter((i) => typeof i.str === "string" && i.str.trim() !== "")
    .map((i) => ({ str: i.str, x: i.transform[4], y: i.transform[5], largura: i.width ?? 0, altura: i.height || Math.abs(i.transform[3]) || 10 }))
    .sort((a, b) => b.y - a.y || a.x - b.x);

  const linhas = [];
  for (const it of validos) {
    const atual = linhas[linhas.length - 1];
    if (atual && Math.abs(atual.y - it.y) <= tolerancia) atual.itens.push(it);
    else linhas.push({ y: it.y, itens: [it] });
  }

  return linhas.map((l) => {
    const ordenados = [...l.itens].sort((a, b) => a.x - b.x);
    let texto = "";
    let fim = null;
    for (const it of ordenados) {
      if (fim !== null) {
        const folga = it.x - fim;
        if (folga > it.altura * 0.2 && !texto.endsWith(" ") && !it.str.startsWith(" ")) texto += " ";
      }
      texto += it.str;
      fim = it.x + it.largura;
    }
    return { y: l.y, x: ordenados[0].x, texto: texto.replace(/\s+/g, " ").trim() };
  });
}

const ehNumeroDePagina = (t) =>
  /^(p[aá]g(ina|\.)?\s*)?\d{1,4}(\s*(de|\/)\s*\d{1,4})?$/i.test(t.trim()) || /^[-–—]\s*\d{1,4}\s*[-–—]$/.test(t.trim());

const chaveDeRepeticao = (t) => t.toLowerCase().replace(/\d+/g, "#").replace(/\s+/g, " ").trim();

// Tira cabeçalhos e rodapés: linhas que se repetem nas primeiras/últimas posições de várias páginas.
export function removerCabecalhoRodape(paginas) {
  const total = paginas.length;
  const candidatas = (linhas) => [...linhas.slice(0, 2), ...linhas.slice(-2)];
  const contagem = new Map();
  for (const linhas of paginas) {
    for (const k of new Set(candidatas(linhas).map((l) => chaveDeRepeticao(l.texto)))) {
      contagem.set(k, (contagem.get(k) ?? 0) + 1);
    }
  }
  const minimo = Math.max(2, Math.ceil(total * 0.4));
  const removidas = new Set();

  const filtradas = paginas.map((linhas) => {
    const nasPontas = new Set(candidatas(linhas));
    return linhas.filter((l) => {
      if (!nasPontas.has(l)) return true;
      if (ehNumeroDePagina(l.texto)) {
        removidas.add(l.texto);
        return false;
      }
      if (total >= 2 && (contagem.get(chaveDeRepeticao(l.texto)) ?? 0) >= minimo) {
        removidas.add(l.texto);
        return false;
      }
      return true;
    });
  });
  return { paginas: filtradas, removidas: [...removidas] };
}

const MARCADOR_TITULO = /^(CAP[ÍI]TULO|T[ÍI]TULO|SE[ÇC][ÃA]O|SUBSE[ÇC][ÃA]O|LIVRO|ANEXO|Cap[íi]tulo|T[íi]tulo|Se[çc][ãa]o|Subse[çc][ãa]o|Livro|Anexo)\s+([IVXLCDM]+|\d+|[ÚUúu]NICO|[Úú]nico)\b/;
const MARCADOR_ARTIGO = /^Art\.?\s*(\d+)\s*[ºo°]?(-[A-Z])?/;
const MARCADORES_ITEM = [
  /^(§\s*\d+\s*[ºo°]?|Par[áa]grafo [úu]nico)/,
  /^[IVXLCDM]+\s*[-–—]\s/,
  /^[a-z]\)\s/,
  /^[IVXLCDM]+(\.\d+)+(\.[a-z])?\s/,
  /^\d+(\.\d+)+\s/,
];
const terminaFrase = (t) => /[.;:!?»”")]$/.test(t);

// Título de capítulo/seção: começa com o marcador e é curto, sem ponto final
// (uma frase como "Seção 3 do contrato prevê que..." não conta).
const ehTitulo = (t) => MARCADOR_TITULO.test(t) && t.length <= 90 && !/[.;:]$/.test(t);
const comecaBloco = (t) => ehTitulo(t) || MARCADOR_ARTIGO.test(t) || MARCADORES_ITEM.some((r) => r.test(t));

// "Art. 5o" -> "Art. 5º" ; "Art. 10" -> "Art. 10." (ordinal só de 1 a 9, como nas leis)
export function normalizarArtigo(trecho) {
  const m = MARCADOR_ARTIGO.exec(trecho);
  if (!m) return null;
  const n = Number(m[1]);
  return { titulo: `Art. ${n}${n <= 9 ? "º" : "."}${m[2] ?? ""}`, resto: trecho.slice(m[0].length).replace(/^[\s.\-–—]+/, "") };
}

// Linhas de UMA página viram parágrafos (lista de textos).
export function montarParagrafos(linhas) {
  if (linhas.length === 0) return [];
  const folgas = [];
  for (let i = 1; i < linhas.length; i++) folgas.push(linhas[i - 1].y - linhas[i].y);
  const ordenadas = [...folgas].sort((a, b) => a - b);
  const mediana = ordenadas.length ? ordenadas[Math.floor(ordenadas.length / 2)] : 12;

  const paragrafos = [];
  let atual = "";
  let anterior = null;
  for (let i = 0; i < linhas.length; i++) {
    const t = linhas[i].texto;
    const folga = i > 0 ? linhas[i - 1].y - linhas[i].y : 0;
    // Parágrafo novo: começa com marcador (Art., §, inciso...), ou há um espaço maior que o normal
    // depois de uma frase terminada, ou o espaço é muito grande (títulos sem ponto final).
    const novo = i === 0 || comecaBloco(t) || (folga > mediana * 1.6 && terminaFrase(anterior)) || folga > mediana * 2.2;
    if (novo) {
      if (atual) paragrafos.push(atual);
      atual = t;
    } else if (/[a-zà-ÿ]-$/.test(atual) && /^[a-zà-ÿ]/.test(t)) {
      atual = atual.slice(0, -1) + t; // palavra quebrada com hífen no fim da linha
    } else {
      atual = `${atual} ${t}`;
    }
    anterior = t;
  }
  if (atual) paragrafos.push(atual);
  return paragrafos;
}

// Paragrafos de uma página -> blocos Markdown (títulos viram "## ..."). Devolve também as contagens.
export function paragrafosParaMarkdown(paragrafos, estado) {
  const blocos = [];
  for (let i = 0; i < paragrafos.length; i++) {
    const p = paragrafos[i];
    if (ehTitulo(p)) {
      const rotulo = MARCADOR_TITULO.exec(p)[0];
      let nome = p.slice(rotulo.length).replace(/^[\s\-–—]+/, "");
      const proximo = paragrafos[i + 1];
      if (!nome && proximo && proximo.length <= 80 && !terminaFrase(proximo) && !comecaBloco(proximo)) {
        nome = proximo; // "CAPÍTULO I" e, na linha de baixo, "DISPOSIÇÕES GERAIS"
        i++;
      }
      blocos.push(`## ${nome ? `${rotulo} - ${nome}` : rotulo}`);
      estado.titulos++;
      continue;
    }
    const artigo = normalizarArtigo(p);
    if (artigo) {
      blocos.push(artigo.resto ? `## ${artigo.titulo}\n${artigo.resto}` : `## ${artigo.titulo}`);
      estado.artigos++;
      continue;
    }
    // texto que o próprio PDF já começa com "#" não pode virar título por acidente
    blocos.push(p.replace(/^#+\s*/, ""));
  }
  return blocos;
}

export function montarMarkdown(meta, paginasDeLinhas, avisoDeOrigem) {
  const estado = { artigos: 0, titulos: 0 };
  const { paginas, removidas } = removerCabecalhoRodape(paginasDeLinhas);
  const partes = [];
  paginas.forEach((linhas, i) => {
    const blocos = paragrafosParaMarkdown(montarParagrafos(linhas), estado);
    if (blocos.length > 0) partes.push(`<!-- pagina: ${i + 1} -->\n${blocos.join("\n\n")}`);
  });

  const cabecalho = [
    "---",
    `id: ${meta.id}`,
    `titulo: ${meta.titulo}`,
    `versao: ${meta.versao}`,
    `data: ${meta.data}`,
    `fonte: ${meta.fonte}`,
    `escopo: ${meta.escopo}`,
    `status: ${meta.status}`,
    "---",
    "",
    `<!-- ${avisoDeOrigem} REVISE o texto antes de trocar o status para VIGENTE. -->`,
    "",
  ].join("\n");

  return {
    markdown: `${cabecalho}\n${partes.join("\n\n")}\n`,
    estatisticas: {
      paginas: paginasDeLinhas.length,
      paginasComTexto: partes.length,
      artigos: estado.artigos,
      titulos: estado.titulos,
      removidas,
    },
  };
}

// ====================== Linha de comando ======================

function lerArgumentos(argv) {
  const [arquivo, ...resto] = argv;
  const opcoes = {};
  for (let i = 0; i < resto.length; i++) {
    const a = resto[i];
    if (!a.startsWith("--")) throw new Error(`Argumento inesperado: "${a}"`);
    const nome = a.slice(2);
    if (nome === "forcar") opcoes.forcar = true;
    else {
      const valor = resto[++i];
      if (valor === undefined || valor.startsWith("--")) throw new Error(`Falta o valor de --${nome}`);
      opcoes[nome] = valor;
    }
  }
  return { arquivo, opcoes };
}

export function validarMeta(o) {
  const erros = [];
  for (const c of ["id", "titulo", "versao", "escopo"]) if (!o[c]) erros.push(`falta --${c}`);
  if (o.id && !/^[a-z0-9-]+$/.test(o.id)) erros.push("--id deve ter só letras minúsculas, números e hífen");
  if (o.escopo && !/^[a-z0-9-]+$/.test(o.escopo)) erros.push('--escopo deve ser "global" ou o id de uma empresa (letras minúsculas, números e hífen)');
  for (const c of ["titulo", "versao", "data", "fonte"]) if (o[c] && /[\r\n]/.test(o[c])) erros.push(`--${c} não pode ter quebra de linha`);
  return erros;
}

async function extrairLinhas(caminhoPdf) {
  let pdfjs;
  try {
    pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  } catch (e) {
    const motivo = String(e && e.message ? e.message : e).split("\n")[0];
    throw new Error(`Não consegui carregar a biblioteca de leitura de PDF (${motivo}).\nInstale (ou reinstale) com:  npm install --save-dev pdfjs-dist`);
  }
  const doc = await pdfjs.getDocument({
    data: new Uint8Array(readFileSync(caminhoPdf)),
    useSystemFonts: true,
    isEvalSupported: false,
    verbosity: 0,
  }).promise;

  const paginas = [];
  for (let n = 1; n <= doc.numPages; n++) {
    const pagina = await doc.getPage(n);
    const conteudo = await pagina.getTextContent();
    paginas.push(agruparLinhas(conteudo.items));
  }
  return paginas;
}

export async function principal(argv) {
  const { arquivo, opcoes } = lerArgumentos(argv);
  if (!arquivo || arquivo.startsWith("--")) throw new Error("Informe o caminho do PDF como primeiro argumento.");
  if (!existsSync(arquivo)) throw new Error(`Arquivo não encontrado: ${arquivo}`);

  const meta = {
    id: opcoes.id,
    titulo: opcoes.titulo,
    versao: opcoes.versao,
    data: opcoes.data ?? "",
    fonte: opcoes.fonte ?? "",
    escopo: opcoes.escopo,
    status: "RASCUNHO", // sempre: o texto precisa ser revisado por uma pessoa antes de valer
  };
  const erros = validarMeta(meta);
  if (erros.length > 0) throw new Error(`Corrija e rode de novo:\n - ${erros.join("\n - ")}`);

  const pasta = opcoes.saida ?? path.join(process.cwd(), "content", "documentos");
  const destino = path.join(pasta, `${meta.id}.md`);
  if (existsSync(destino) && !opcoes.forcar) {
    throw new Error(`Já existe ${destino}. Use --forcar para substituir (isso apaga as suas revisões nele).`);
  }

  const paginasDeLinhas = await extrairLinhas(arquivo);
  const aviso = `Gerado por scripts/importar-pdf.mjs a partir de "${path.basename(arquivo)}" em ${new Date().toISOString().slice(0, 10)}.`;
  const { markdown, estatisticas } = montarMarkdown(meta, paginasDeLinhas, aviso);

  if (estatisticas.paginasComTexto === 0) {
    throw new Error("Nenhum texto foi encontrado no PDF. Provavelmente ele é escaneado (só imagem). Este importador não faz OCR.");
  }

  mkdirSync(pasta, { recursive: true });
  writeFileSync(destino, markdown, "utf8");

  const sem = estatisticas.paginas - estatisticas.paginasComTexto;
  console.log(`\nArquivo criado: ${destino}`);
  console.log(`Páginas: ${estatisticas.paginas} (${estatisticas.paginasComTexto} com texto) | artigos: ${estatisticas.artigos} | títulos: ${estatisticas.titulos}`);
  if (estatisticas.removidas.length > 0) {
    console.log(`Cabeçalhos/rodapés removidos (confira se não perdeu texto útil):`);
    for (const r of estatisticas.removidas.slice(0, 6)) console.log(`   - "${r}"`);
  }
  if (sem > 0) console.log(`ATENÇÃO: ${sem} página(s) sem texto (imagem ou página em branco). Confira o PDF.`);
  console.log(`\nPróximos passos:\n  1. Abra o arquivo e compare com o PDF original (artigos, números, incisos, tabelas).\n  2. Corrija o que for preciso.\n  3. Troque "status: RASCUNHO" por "status: VIGENTE" para a IA passar a consultá-lo.`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  principal(process.argv.slice(2)).catch((e) => {
    console.error(`\nERRO: ${e.message}`);
    process.exit(1);
  });
}
