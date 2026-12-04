import { companies } from "@/data/mock-db";
import { listarUsuarios } from "@/lib/auth/usuarios";
import type { Company, User } from "@/lib/auth/types";

// Regra de ouro: toda consulta recebe QUEM está pedindo e filtra por isso.
// O isolamento entre empresas fica aqui, na camada de dados, e não na tela.
// No banco de produção, o mesmo princípio vira "row-level security" no PostgreSQL.

export function companyName(id: string | null): string {
  if (id === null) return "Plataforma";
  return companies.find((c) => c.id === id)?.name ?? "Empresa desconhecida";
}

export function usersVisibleTo(viewer: User): User[] {
  const todos = listarUsuarios();
  if (viewer.role === "admin") return todos;
  if (viewer.role === "gestor") {
    // Sem empresa, o gestor não vê ninguém (nunca "casa" com os usuários sem empresa).
    return viewer.companyId === null ? [] : todos.filter((u) => u.companyId === viewer.companyId);
  }
  return todos.filter((u) => u.id === viewer.id);
}

export function companiesVisibleTo(viewer: User): Company[] {
  if (viewer.role === "admin") return companies;
  return companies.filter((c) => c.id === viewer.companyId);
}
