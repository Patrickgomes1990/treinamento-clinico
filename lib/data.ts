import { companies, users } from "@/data/mock-db";
import type { Company, User } from "@/lib/auth/types";

// Regra de ouro: toda consulta recebe QUEM está pedindo e filtra por isso.
// O isolamento entre empresas fica aqui, na camada de dados, e não na tela.
// No banco real, o mesmo princípio vira "row-level security" no PostgreSQL.

export function companyName(id: string | null): string {
  if (id === null) return "Plataforma";
  return companies.find((c) => c.id === id)?.name ?? "Empresa desconhecida";
}

export function usersVisibleTo(viewer: User): User[] {
  if (viewer.role === "admin") return users;
  if (viewer.role === "gestor") {
    return users.filter((u) => u.companyId === viewer.companyId);
  }
  return users.filter((u) => u.id === viewer.id);
}

export function companiesVisibleTo(viewer: User): Company[] {
  if (viewer.role === "admin") return companies;
  return companies.filter((c) => c.id === viewer.companyId);
}
