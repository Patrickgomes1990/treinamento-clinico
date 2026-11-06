import type { ItemCorrecao, Modulo, Resultado } from "./types";

// A correção acontece SEMPRE no servidor. O navegador só envia os índices
// escolhidos e nunca recebe o gabarito antes de responder.
export function corrigir(modulo: Modulo, respostas: unknown): Resultado {
  if (!Array.isArray(respostas) || respostas.length !== modulo.questoes.length) {
    throw new Error("Respostas inválidas.");
  }

  const itens: ItemCorrecao[] = modulo.questoes.map((q, i) => {
    const r = respostas[i];
    if (typeof r !== "number" || !Number.isInteger(r) || r < 0 || r >= q.opcoes.length) {
      throw new Error("Respostas inválidas.");
    }
    return {
      questaoId: q.id,
      enunciado: q.enunciado,
      opcoes: q.opcoes,
      escolhida: r,
      correta: q.correta,
      acertou: r === q.correta,
      explicacao: q.explicacao,
    };
  });

  const acertos = itens.filter((i) => i.acertou).length;
  const total = itens.length;
  const nota = Math.round((acertos / total) * 100);

  return { moduloId: modulo.id, acertos, total, nota, notaMinima: modulo.notaMinima, aprovado: nota >= modulo.notaMinima, itens };
}
