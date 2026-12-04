// Um "trecho" é a menor unidade que a IA pode consultar e citar.
export interface Trecho {
  id: string; // ex.: "modulo:marco-legal#2" ou "doc:pop-alfa-001#3"
  origem: "modulo" | "documento";
  titulo: string; // "Módulo 2: Marco legal..." ou título do documento
  secao: string; // título da aula ou do capítulo/artigo
  detalhe: string; // aula "..." / versão 1.0, p. 3
  texto: string;
  escopo: string; // "global" (todas as empresas) ou o id de UMA empresa
}

export interface Documento {
  id: string;
  titulo: string;
  versao: string;
  data: string;
  fonte: string;
  escopo: string;
  status: string; // só "VIGENTE" entra na busca
}
