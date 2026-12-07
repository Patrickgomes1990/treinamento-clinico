import { NextResponse } from "next/server";

export async function POST(req: Request) {
  const { username, password } = await req.json();
  if (!username || !password) {
    return NextResponse.json({ error: "Informe usuário e senha." }, { status: 400 });
  }

  const issuer = (process.env.OIDC_ISSUER || "").replace(/\/$/, "");
  const clientId = process.env.OIDC_CLIENT_ID || "";
  const clientSecret = process.env.OIDC_CLIENT_SECRET || "";

  // Diagnóstico no terminal do npm run dev - NÃO aparece para o usuário
  console.log("=== LOGIN-DIRECT DEBUG ===");
  console.log("issuer:", issuer);
  console.log("clientId:", clientId);
  console.log("tem clientSecret:", Boolean(clientSecret));
  console.log("username recebido:", username);
  console.log("token URL:", `${issuer}/protocol/openid-connect/token`);

  const params = new URLSearchParams({
    grant_type: "password",
    client_id: clientId,
    username: username.trim(),
    password,
    scope: "openid profile email",
  });
  // Só envia client_secret se o client for confidencial.
  // Se o seu client é PÚBLICO (PKCE), enviar secret errado quebra tudo.
  if (clientSecret) {
    params.set("client_secret", clientSecret);
  }

  const tokenRes = await fetch(`${issuer}/protocol/openid-connect/token`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: params,
  });

  const data = await tokenRes.json().catch(() => ({}));

  if (!tokenRes.ok) {
    console.error("Keycloak recusou:", tokenRes.status, data);
    // Mostra o motivo real só no terminal, não na tela
    return NextResponse.json(
      { error: data.error_description || data.error || "Usuário ou senha inválidos." },
      { status: 401 }
    );
  }

  console.log("Keycloak OK - token recebido");
  const res = NextResponse.json({ ok: true });
  res.cookies.set("session", data.id_token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 8,
  });
  return res;
}