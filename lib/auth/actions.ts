"use server";

import { redirect } from "next/navigation";
import { users } from "@/data/mock-db";
import { lerConfig, urlDeLogout } from "./oidc";
import { auth, homeFor, modoOidc } from "./session";

// Só existe no login simulado. Com o Keycloak, o login é por /api/auth/login.
export async function signInAs(formData: FormData) {
  if (modoOidc()) redirect("/login");

  const userId = String(formData.get("userId") ?? "");
  const ok = await auth.signIn(userId);
  const user = users.find((u) => u.id === userId);
  if (!ok || !user) redirect("/login");
  redirect(homeFor(user.role));
}

export async function signOut() {
  await auth.signOut();

  // Encerra também a sessão no Keycloak, para o próximo login pedir a senha de novo.
  let destino = "/login";
  if (modoOidc()) {
    try {
      destino = await urlDeLogout(lerConfig());
    } catch (e) {
      console.error("[logout] não consegui montar o logout do Keycloak:", e instanceof Error ? e.message : e);
    }
  }
  redirect(destino);
}
