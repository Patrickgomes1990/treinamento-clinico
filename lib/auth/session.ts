import { redirect } from "next/navigation";
import { mockAuth } from "./mock-auth";
import type { AuthProvider, Role, User } from "./types";

// Para trocar pelo login real, aponte para outro provider aqui.
export const auth: AuthProvider = mockAuth;

export function homeFor(role: Role): string {
  if (role === "gestor") return "/gestor";
  if (role === "admin") return "/admin";
  return "/";
}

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
