"use server";

import { redirect } from "next/navigation";
import { users } from "@/data/mock-db";
import { auth, homeFor } from "./session";

export async function signInAs(formData: FormData) {
  const userId = String(formData.get("userId") ?? "");
  const ok = await auth.signIn(userId);
  const user = users.find((u) => u.id === userId);
  if (!ok || !user) redirect("/login");
  redirect(homeFor(user.role));
}

export async function signOut() {
  await auth.signOut();
  redirect("/login");
}
