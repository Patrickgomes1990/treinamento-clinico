import type { User } from "@/lib/auth/types";
import { buscarNoMaterial, type RespostaBusca } from "./busca";
import { carregarModulos, obterModulo } from "./content";
import { corrigir } from "./grade";
import { registrarTentativa, tentativasDoUsuario } from "./tentativas";
import { calcularTrilha } from "./trilha";
import type { ItemTrilha, Modulo, Resultado } from "./types";

// Regras de negócio do treinamento. Toda função recebe QUEM está pedindo
// (mesmo princípio de lib/data.ts) e nada aqui confia no que vem do navegador.

export function trilhaDoAluno(user: User): ItemTrilha[] {
  return calcularTrilha(carregarModulos(), tentativasDoUsuario(user.id));
}

// Um módulo só pode ser aberto ou respondido se estiver liberado para este aluno.
export function moduloLiberado(user: User, moduloId: string): Modulo | null {
  const item = trilhaDoAluno(user).find((t) => t.id === moduloId);
  if (!item || item.status === "bloqueado") return null;
  return obterModulo(moduloId) ?? null;
}

export type ResultadoProva =
  | { ok: true; resultado: Resultado; trilha: ItemTrilha[] }
  | { ok: false; erro: string };

export function submeterProva(user: User, moduloId: string, respostas: unknown): ResultadoProva {
  const modulo = moduloLiberado(user, moduloId);
  if (!modulo) return { ok: false, erro: "Este módulo ainda não está liberado para você." };

  let resultado: Resultado;
  try {
    resultado = corrigir(modulo, respostas);
  } catch {
    return { ok: false, erro: "Não consegui registrar suas respostas. Tente novamente." };
  }

  registrarTentativa({
    userId: user.id,
    companyId: user.companyId,
    moduloId: modulo.id,
    moduloVersao: modulo.versao,
    nota: resultado.nota,
    acertos: resultado.acertos,
    total: resultado.total,
    aprovado: resultado.aprovado,
    respostas: resultado.itens.map((i) => i.escolhida),
  });

  return { ok: true, resultado, trilha: trilhaDoAluno(user) };
}

// A busca só enxerga módulos já liberados para o aluno (não vaza conteúdo bloqueado).
export function perguntarAoMaterialDoAluno(user: User, texto: string): RespostaBusca {
  const liberados = trilhaDoAluno(user)
    .filter((t) => t.status !== "bloqueado")
    .map((t) => obterModulo(t.id))
    .filter((m): m is Modulo => Boolean(m));
  return buscarNoMaterial(liberados, texto.slice(0, 500));
}
