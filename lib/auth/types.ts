export type Role = "aluno" | "gestor" | "admin";

export interface Company {
  id: string;
  name: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  companyId: string | null; // null = administrador da plataforma
}

// Contrato do login. Hoje: MockAuth. Depois: Keycloak/OIDC (SSO real).
export interface AuthProvider {
  signIn(userId: string): Promise<boolean>;
  signOut(): Promise<void>;
  currentUser(): Promise<User | null>;
}
