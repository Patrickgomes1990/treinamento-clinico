import type { Company, User } from "@/lib/auth/types";

export const companies: Company[] = [
  { id: "alfa", name: "Alfa Pesquisa Clínica" },
  { id: "beta", name: "Beta Research" },
];

export const users: User[] = [
  { id: "u1", name: "Ana Souza", email: "ana@alfa.example", role: "aluno", companyId: "alfa" },
  { id: "u2", name: "Diego Martins", email: "diego@alfa.example", role: "aluno", companyId: "alfa" },
  { id: "u3", name: "Carlos Lima", email: "carlos@alfa.example", role: "gestor", companyId: "alfa" },
  { id: "u4", name: "Bruno Alves", email: "bruno@beta.example", role: "aluno", companyId: "beta" },
  { id: "u5", name: "Elisa Prado", email: "elisa@beta.example", role: "aluno", companyId: "beta" },
  { id: "u6", name: "Beatriz Rocha", email: "beatriz@beta.example", role: "gestor", companyId: "beta" },
  { id: "u7", name: "Administrador da plataforma", email: "admin@plataforma.example", role: "admin", companyId: null },
];
