import type { User } from "@/lib/auth/types";
import { usersVisibleTo } from "@/lib/data";
import { carregarModulos } from "./content";
import { tentativasDeUsuarios } from "./tentativas";
import { resumirProgresso } from "./trilha";

// Quem pode ver quem é decidido por usersVisibleTo (lib/data.ts):
// gestor vê só a própria empresa; administrador vê todas.
export function relatorioDeAlunos(viewer: User) {
  const alunos = usersVisibleTo(viewer).filter((u) => u.role === "aluno");
  const modulos = carregarModulos();
  const tentativas = tentativasDeUsuarios(alunos.map((a) => a.id));
  return alunos.map((aluno) => ({ aluno, ...resumirProgresso(modulos, tentativas.get(aluno.id) ?? []) }));
}

export function formatarData(iso: string | null): string {
  if (!iso) return "Sem atividade";
  return new Date(iso).toLocaleString("pt-BR", {
    timeZone: "America/Sao_Paulo",
    dateStyle: "short",
    timeStyle: "short",
  });
}
