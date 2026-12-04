import { assinarHS256, verificarHS256 } from "./jwt";
import {
  aleatorio,
  descobrir,
  gerarPkce,
  lerConfig,
  mapearClaims,
  trocarCodigo,
  urlDeAutorizacao,
  verificarIdToken,
  type ConfigOidc,
} from "./oidc";
import { homeFor } from "./rotas";
import type { User } from "./types";
import { buscarUsuario, registrarUsuario } from "./usuarios";

// Os dois passos do login, escritos com Request/Response padrão da web
// (por isso dá para testar sem o Next.js). As rotas em app/api/auth só repassam.

type Fetch = typeof fetch;

export const COOKIE_SESSAO = "treino_session";
export const COOKIE_TX = "treino_oidc";
export const DURACAO_SESSAO_S = 8 * 60 * 60; // 8 horas
const DURACAO_TX_S = 10 * 60; // 10 minutos para concluir o login

function cookie(nome: string, valor: string, o: { maxAge: number; path: string; secure: boolean }): string {
  return `${nome}=${valor}; Path=${o.path}; HttpOnly; SameSite=Lax; Max-Age=${o.maxAge}${o.secure ? "; Secure" : ""}`;
}

function apagar(nome: string, path: string, secure: boolean): string {
  return cookie(nome, "", { maxAge: 0, path, secure });
}

export function lerCookie(req: Request, nome: string): string | null {
  const h = req.headers.get("cookie");
  if (!h) return null;
  for (const par of h.split(/;\s*/)) {
    const i = par.indexOf("=");
    if (i > 0 && par.slice(0, i) === nome) return par.slice(i + 1);
  }
  return null;
}

function redirecionar(url: string, cookies: string[]): Response {
  const h = new Headers({ Location: url, "Cache-Control": "no-store" });
  for (const c of cookies) h.append("Set-Cookie", c);
  return new Response(null, { status: 302, headers: h });
}

export function carregarConfig(): { cfg: ConfigOidc } | { resposta: Response } {
  try {
    return { cfg: lerConfig() };
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Configuração de login inválida.";
    return { resposta: new Response(`Login indisponível: ${msg}`, { status: 500 }) };
  }
}

// Passo 1: gera state, nonce e PKCE, guarda num cookie assinado e manda o usuário ao Keycloak.
export async function iniciarLogin(cfg: ConfigOidc, f: Fetch = fetch, agoraMs: number = Date.now()): Promise<Response> {
  const seguro = cfg.appUrl.startsWith("https://");
  let d;
  try {
    d = await descobrir(cfg, f);
  } catch (e) {
    console.error("[login] não consegui falar com o Keycloak:", e instanceof Error ? e.message : e);
    return redirecionar(`${cfg.appUrl}/login?erro=indisponivel`, []);
  }

  const { verifier, challenge } = gerarPkce();
  const state = aleatorio();
  const nonce = aleatorio();
  const tx = assinarHS256({ state, nonce, verifier, exp: Math.floor(agoraMs / 1000) + DURACAO_TX_S }, cfg.segredo);

  return redirecionar(urlDeAutorizacao(cfg, d, { state, nonce, challenge }), [
    cookie(COOKIE_TX, tx, { maxAge: DURACAO_TX_S, path: "/api/auth", secure: seguro }),
  ]);
}

// Passo 2: o Keycloak devolve o usuário com "code" e "state". Valida tudo e abre a sessão.
export async function concluirLogin(
  req: Request,
  cfg: ConfigOidc,
  f: Fetch = fetch,
  agoraMs: number = Date.now()
): Promise<Response> {
  const seguro = cfg.appUrl.startsWith("https://");
  const limparTx = apagar(COOKIE_TX, "/api/auth", seguro);
  const falha = (erro: string) => redirecionar(`${cfg.appUrl}/login?erro=${erro}`, [limparTx]);

  const url = new URL(req.url);
  if (url.searchParams.get("error")) return falha("negado");

  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const bruto = lerCookie(req, COOKIE_TX);
  const tx = bruto ? verificarHS256(bruto, cfg.segredo, agoraMs) : null;
  if (!code || !state || !tx || tx.state !== state || typeof tx.nonce !== "string" || typeof tx.verifier !== "string") {
    return falha("sessao-expirada");
  }

  try {
    const d = await descobrir(cfg, f);
    const idToken = await trocarCodigo(cfg, d, code, tx.verifier, f);
    const claims = await verificarIdToken(idToken, cfg, d, tx.nonce, f, agoraMs);

    const m = mapearClaims(claims);
    if (!m.ok) return falha(m.erro === "token-invalido" ? "falha-login" : m.erro);

    registrarUsuario(m.usuario);
    const sessao = assinarHS256({ sub: m.usuario.id, exp: Math.floor(agoraMs / 1000) + DURACAO_SESSAO_S }, cfg.segredo);
    return redirecionar(`${cfg.appUrl}${homeFor(m.usuario.role)}`, [
      limparTx,
      cookie(COOKIE_SESSAO, sessao, { maxAge: DURACAO_SESSAO_S, path: "/", secure: seguro }),
    ]);
  } catch (e) {
    console.error("[login] falha ao concluir:", e instanceof Error ? e.message : e);
    return falha("falha-login");
  }
}

// Lê o cookie de sessão e devolve o usuário (ou null). O perfil vem do banco, não do cookie.
export function usuarioDoCookie(valor: string | undefined, segredo: string | undefined, agoraMs: number = Date.now()): User | null {
  if (!valor || !segredo) return null;
  const s = verificarHS256(valor, segredo, agoraMs);
  return s && typeof s.sub === "string" ? buscarUsuario(s.sub) : null;
}
