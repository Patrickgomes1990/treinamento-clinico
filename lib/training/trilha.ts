import type { ItemTrilha, Situacao, Tentativa } from "./types";

interface ModuloResumo {
  id: string;
  ordem: number;
  titulo: string;
  nivel: string;
  duracaoMin: number;
}

// Regra de liberação: um módulo só abre quando o anterior foi aprovado.
export function calcularTrilha(modulos: ModuloResumo[], tentativas: Tentativa[]): ItemTrilha[] {
  let anteriorAprovado = true;
  return modulos.map((m) => {
    const doModulo = tentativas.filter((t) => t.moduloId === m.id);
    const aprovado = doModulo.some((t) => t.aprovado);
    const melhorNota = doModulo.length ? Math.max(...doModulo.map((t) => t.nota)) : null;
    const status = aprovado ? "aprovado" : anteriorAprovado ? "disponivel" : "bloqueado";
    anteriorAprovado = aprovado;
    return {
      id: m.id,
      ordem: m.ordem,
      titulo: m.titulo,
      nivel: m.nivel,
      duracaoMin: m.duracaoMin,
      status,
      melhorNota,
      tentativas: doModulo.length,
    } as ItemTrilha;
  });
}

export function resumirProgresso(modulos: ModuloResumo[], tentativas: Tentativa[]) {
  const itens = calcularTrilha(modulos, tentativas);
  const aprovados = itens.filter((i) => i.status === "aprovado").length;
  const ultimaAtividade = tentativas.length ? tentativas.map((t) => t.criadoEm).sort().slice(-1)[0] : null;
  const situacao: Situacao =
    itens.length > 0 && aprovados === itens.length ? "Concluiu" : tentativas.length > 0 ? "Em andamento" : "Não iniciou";
  return { itens, aprovados, total: itens.length, ultimaAtividade, situacao };
}
