import { cookies } from "next/headers";
import { COOKIE_SESSAO, usuarioDoCookie } from "./fluxo";
import type { AuthProvider } from "./types";

// Sessão do login real (Keycloak). O login em si é feito por redirecionamento
// (/api/auth/login e /api/auth/callback), por isso signIn não faz nada aqui.
export const oidcAuth: AuthProvider = {
  async signIn() {
    return false;
  },

  async signOut() {
    const jar = await cookies();
    jar.delete(COOKIE_SESSAO);
  },

  async currentUser() {
    const jar = await cookies();
    return usuarioDoCookie(jar.get(COOKIE_SESSAO)?.value, process.env.AUTH_SECRET);
  },
};
