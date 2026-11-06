export interface Secao {
  titulo: string;
  texto: string;
}

export interface Questao {
  id: string;
  enunciado: string;
  opcoes: string[];
  correta: number; // índice da opção correta. NUNCA enviar ao navegador antes da correção.
  explicacao: string;
}

export interface Modulo {
  id: string;
  ordem: number;
  titulo: string;
  nivel: string;
  notaMinima: number;
  duracaoMin: number;
  status: string; // RASCUNHO ou APROVADO
  versao: string;
  objetivos: string[];
  secoes: Secao[];
  questoes: Questao[];
  fontes: string[];
  pendencias: string[]; // notas do autor (<!-- ... -->), invisíveis para o aluno
}

export interface QuestaoPublica {
  id: string;
  enunciado: string;
  opcoes: string[];
}

// Versão do módulo que pode ir para o navegador: sem gabarito e sem notas do autor.
export interface ModuloPublico {
  id: string;
  ordem: number;
  titulo: string;
  nivel: string;
  notaMinima: number;
  duracaoMin: number;
  status: string;
  versao: string;
  objetivos: string[];
  secoes: Secao[];
  questoes: QuestaoPublica[];
  fontes: string[];
}

export type StatusModulo = "aprovado" | "disponivel" | "bloqueado";

export interface ItemTrilha {
  id: string;
  ordem: number;
  titulo: string;
  nivel: string;
  duracaoMin: number;
  status: StatusModulo;
  melhorNota: number | null;
  tentativas: number;
}

export interface ItemCorrecao {
  questaoId: string;
  enunciado: string;
  opcoes: string[];
  escolhida: number;
  correta: number;
  acertou: boolean;
  explicacao: string;
}

export interface Resultado {
  moduloId: string;
  acertos: number;
  total: number;
  nota: number;
  notaMinima: number;
  aprovado: boolean;
  itens: ItemCorrecao[];
}

export interface Tentativa {
  moduloId: string;
  nota: number;
  aprovado: boolean;
  criadoEm: string; // ISO 8601, UTC
}

export type Situacao = "Não iniciou" | "Em andamento" | "Concluiu";
