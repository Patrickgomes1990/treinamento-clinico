
import { connection } from "next/server";
import { carregarConfig, iniciarLogin } from "@/lib/auth/fluxo";

export async function GET() {
  await connection();

  const c = carregarConfig();
  if ("resposta" in c) return c.resposta;

  return iniciarLogin(c.cfg);
}
