
import { describe, expect, it } from "vitest";
import { buscarTrechos } from "../../lib/conhecimento/busca";
import type { Trecho } from "../../lib/conhecimento/tipos";

function criarTrecho(id: string, texto: string): Trecho {
  return {
    id,
    origem: "documento",
    titulo: "Documento de teste",
    secao: "",
    detalhe: "versão 1.0",
    texto,
    escopo: "global",
  };
}

describe("Busca lexical BM25", () => {
  it("deve retornar lista vazia quando a pergunta estiver vazia", () => {
    const resultado = buscarTrechos(
      [criarTrecho("doc-1", "Documento sobre pesquisa clínica")],
      ""
    );

    expect(resultado).toEqual([]);
  });

  it("deve recuperar o documento relacionado à pergunta", () => {
    const trechos = [
      criarTrecho(
        "doc-eventos",
        "O investigador comunica eventos adversos graves ao patrocinador."
      ),
      criarTrecho(
        "doc-documentos",
        "Os documentos essenciais ficam armazenados no arquivo."
      ),
    ];

    const resultado = buscarTrechos(
      trechos,
      "eventos adversos patrocinador"
    );

    expect(resultado.length).toBeGreaterThan(0);
    expect(resultado[0].trecho.id).toBe("doc-eventos");
  });

  it("deve respeitar a quantidade máxima de resultados", () => {
    const trechos = Array.from({ length: 10 }, (_, i) =>
      criarTrecho(
        `doc-${i}`,
        "pesquisa clínica documentos protocolo treinamento"
      )
    );

    const resultado = buscarTrechos(
      trechos,
      "pesquisa clínica protocolo",
      3
    );

    expect(resultado).toHaveLength(3);
  });
});
