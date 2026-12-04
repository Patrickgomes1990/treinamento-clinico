import { createHash, randomBytes } from "node:crypto";
import { companies } from "../../data/mock-db";
import { validarClaimsIdToken, verificarRS256, type Claims, type Jwk } from "./jwt";
import type { Role, User } from "./types";

// Login OIDC (Authorization Code + PKCE) contra o Keycloak.

type Fetch = typeof fetch;

export interface ConfigOidc {
  issuer: string; // ex.: http://localhost:8080/realms/treinamento
  clientId: string;
  clientSecret: string;
  appUrl: string; // ex.: http://localhost:3000
  segredo: string; // assina os cookies (mínimo 32 caracteres)
}

export function lerConfig(env: Record<string, string | undefined> = process.env): ConfigOidc {
  const exigidas = ["OIDC_ISSUER", "OIDC_CLIENT_ID", "OIDC_CLIENT_SECRET", "APP_URL", "AUTH_SECRET"];
  const faltando = exigidas.filter((k) => !env[k]);
  if (faltando.length > 0) throw new Error(`Faltam variáveis no .env.local: ${faltando.join(", ")}`);

  const segredo = env.AUTH_SECRET as string;
  if (segredo.length < 32) throw new Error("AUTH_SECRET precisa ter pelo menos 32 caracteres.");

  return {
    issuer: (env.OIDC_ISSUER as string).replace(/\/+$/, ""),
    clientId: env.OIDC_CLIENT_ID as string,
    clientSecret: env.OIDC_CLIENT_SECRET as string,
    appUrl: (env.APP_URL as string).replace(/\/+$/, ""),
    segredo,
  };
}

// ---------- Descoberta e chaves públicas (com cache curto) ----------

export interface Descoberta {
  issuer: string;
  authorization_endpoint: string;
  token_endpoint: string;
  jwks_uri: string;
  end_session_endpoint?: string;
}

const TTL_MS = 10 * 60 * 1000;
const cacheDescoberta = new Map<string, { valor: Descoberta; ate: number }>();
const cacheChaves = new Map<string, { valor: Jwk[]; ate: number }>();

async function buscarJson(url: string, f: Fetch, init?: RequestInit): Promise<unknown> {
  const res = await f(url, { ...init, signal: AbortSignal.timeout(8000), cache: "no-store" });
  if (!res.ok) throw new Error(`HTTP ${res.status} em ${new URL(url).pathname}`);
  return res.json();
}

export async function descobrir(cfg: ConfigOidc, f: Fetch = fetch): Promise<Descoberta> {
  const guardado = cacheDescoberta.get(cfg.issuer);
  if (guardado && guardado.ate > Date.now()) return guardado.valor;

  const d = (await buscarJson(`${cfg.issuer}/.well-known/openid-configuration`, f)) as Partial<Descoberta>;
  if (d.issuer !== cfg.issuer) throw new Error("O issuer informado pelo servidor é diferente do configurado.");
  if (!d.authorization_endpoint || !d.token_endpoint || !d.jwks_uri) throw new Error("Descoberta OIDC incompleta.");

  cacheDescoberta.set(cfg.issuer, { valor: d as Descoberta, ate: Date.now() + TTL_MS });
  return d as Descoberta;
}

async function chavesPublicas(d: Descoberta, f: Fetch, forcar: boolean): Promise<Jwk[]> {
  const guardado = cacheChaves.get(d.jwks_uri);
  if (!forcar && guardado && guardado.ate > Date.now()) return guardado.valor;
  const corpo = (await buscarJson(d.jwks_uri, f)) as { keys?: Jwk[] };
  const keys = Array.isArray(corpo.keys) ? corpo.keys : [];
  cacheChaves.set(d.jwks_uri, { valor: keys, ate: Date.now() + TTL_MS });
  return keys;
}

// ---------- PKCE, state e nonce ----------

export function aleatorio(bytes = 24): string {
  return randomBytes(bytes).toString("base64url");
}

export function gerarPkce(): { verifier: string; challenge: string } {
  const verifier = aleatorio(32);
  return { verifier, challenge: createHash("sha256").update(verifier).digest("base64url") };
}

export function urlDeAutorizacao(
  cfg: ConfigOidc,
  d: Descoberta,
  p: { state: string; nonce: string; challenge: string }
): string {
  const u = new URL(d.authorization_endpoint);
  u.searchParams.set("client_id", cfg.clientId);
  u.searchParams.set("redirect_uri", `${cfg.appUrl}/api/auth/callback`);
  u.searchParams.set("response_type", "code");
  u.searchParams.set("scope", "openid profile email");
  u.searchParams.set("state", p.state);
  u.searchParams.set("nonce", p.nonce);
  u.searchParams.set("code_challenge", p.challenge);
  u.searchParams.set("code_challenge_method", "S256");
  return u.toString();
}

export async function trocarCodigo(
  cfg: ConfigOidc,
  d: Descoberta,
  code: string,
  verifier: string,
  f: Fetch = fetch
): Promise<string> {
  const corpo = new URLSearchParams({
    grant_type: "authorization_code",
    code,
    redirect_uri: `${cfg.appUrl}/api/auth/callback`,
    client_id: cfg.clientId,
    client_secret: cfg.clientSecret,
    code_verifier: verifier,
  });
  const r = (await buscarJson(d.token_endpoint, f, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: corpo,
  })) as { id_token?: unknown };
  if (typeof r.id_token !== "string") throw new Error("A resposta do servidor não trouxe id_token.");
  return r.id_token;
}

// Verifica assinatura (RS256) e claims. Lança erro com o motivo se algo estiver errado.
export async function verificarIdToken(
  token: string,
  cfg: ConfigOidc,
  d: Descoberta,
  nonce: string,
  f: Fetch = fetch,
  agoraMs: number = Date.now()
): Promise<Claims> {
  let verificado = verificarRS256(token, await chavesPublicas(d, f, false));
  if (!verificado) verificado = verificarRS256(token, await chavesPublicas(d, f, true)); // chave pode ter sido trocada
  if (!verificado) throw new Error("Assinatura do ID token inválida.");

  const motivo = validarClaimsIdToken(verificado.payload, { issuer: cfg.issuer, clientId: cfg.clientId, nonce, agoraMs });
  if (motivo) throw new Error(`ID token recusado (${motivo}).`);
  return verificado.payload;
}

export async function urlDeLogout(cfg: ConfigOidc, f: Fetch = fetch): Promise<string> {
  const d = await descobrir(cfg, f);
  const u = new URL(d.end_session_endpoint ?? `${cfg.issuer}/protocol/openid-connect/logout`);
  u.searchParams.set("client_id", cfg.clientId);
  u.searchParams.set("post_logout_redirect_uri", `${cfg.appUrl}/login`);
  return u.toString();
}

// ---------- Claims do Keycloak -> usuário da plataforma ----------

export type ErroMapeamento = "token-invalido" | "sem-perfil" | "sem-empresa" | "empresa-ambigua";

const PRIORIDADE: Role[] = ["admin", "gestor", "aluno"];

function texto(v: unknown): string {
  return typeof v === "string" ? v.trim() : "";
}

function lista(v: unknown): string[] {
  return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];
}

// Perfil = papel (role) do realm. Empresa = grupo de primeiro nível (ex.: "/alfa").
// Sem perfil, ou aluno/gestor sem uma única empresa conhecida: o acesso é recusado.
export function mapearClaims(c: Claims): { ok: true; usuario: User } | { ok: false; erro: ErroMapeamento } {
  const id = texto(c.sub);
  if (!id) return { ok: false, erro: "token-invalido" };

  const acesso = c.realm_access as { roles?: unknown } | undefined;
  const papeis = [...lista(c.roles), ...lista(acesso?.roles)];
  const papel = PRIORIDADE.find((p) => papeis.includes(p));
  if (!papel) return { ok: false, erro: "sem-perfil" };

  const email = texto(c.email);
  const nome = texto(c.name) || texto(c.preferred_username) || email || "Usuário";

  if (papel === "admin") return { ok: true, usuario: { id, name: nome, email, role: papel, companyId: null } };

  const empresas = [
    ...new Set(
      lista(c.groups)
        .map((g) => g.split("/").filter(Boolean)[0])
        .filter((e): e is string => Boolean(e) && companies.some((x) => x.id === e))
    ),
  ];
  if (empresas.length === 0) return { ok: false, erro: "sem-empresa" };
  if (empresas.length > 1) return { ok: false, erro: "empresa-ambigua" };

  return { ok: true, usuario: { id, name: nome, email, role: papel, companyId: empresas[0] } };
}
