import { cookies } from "next/headers";
import { users } from "@/data/mock-db";
import type { AuthProvider } from "./types";

const COOKIE = "mock_session";

// ATENÇÃO: simulação apenas para desenvolvimento. O cookie guarda o id do
// usuário em texto puro e pode ser forjado. O login real (OIDC) vem na Fase 2.
export const mockAuth: AuthProvider = {
  async signIn(userId) {
    if (!users.some((u) => u.id === userId)) return false;
    const jar = await cookies();
    jar.set(COOKIE, userId, { httpOnly: true, sameSite: "lax", path: "/" });
    return true;
  },

  async signOut() {
    const jar = await cookies();
    jar.delete(COOKIE);
  },

  async currentUser() {
    const jar = await cookies();
    const id = jar.get(COOKIE)?.value;
    return users.find((u) => u.id === id) ?? null;
  },
};
