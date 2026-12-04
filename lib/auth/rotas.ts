import type { Role } from "./types";

// Para onde cada perfil vai depois de entrar.
export function homeFor(role: Role): string {
  if (role === "gestor") return "/gestor";
  if (role === "admin") return "/admin";
  return "/";
}
