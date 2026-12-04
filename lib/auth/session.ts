import { redirect } from "next/navigation";
import { mockAuth } from "./mock-auth";
import { oidcAuth } from "./oidc-auth";
import { homeFor } from "./rotas";
import type { AuthProvider, Role, User } from "./types";

export { homeFor };

// AUTH_MODE=oidc usa o Keycloak. Qualquer outro valor (ou ausente) usa o login simulado.
export function modoOidc(): boolean {
  return process.env.AUTH_MODE === "oidc";
}

export const auth: AuthProvider = modoOidc() ? oidcAuth : mockAuth;

// Use no início de TODA página restrita.
export async function requireUser(): Promise<User> {
  const user = await auth.currentUser();
  if (!user) redirect("/login");
  return user;
}

export async function requireRole(role: Role): Promise<User> {
  const user = await requireUser();
  if (user.role !== role) redirect(homeFor(user.role));
  return user;
}
