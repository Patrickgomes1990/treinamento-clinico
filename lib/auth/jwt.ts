import { createHmac, createPublicKey, timingSafeEqual, verify as verificarAssinatura } from "node:crypto";

// JWT mínimo, só com node:crypto (zero dependências).
//  - HS256: cookies de sessão e de transação do login (assinados por nós).
//  - RS256: ID token vindo do Keycloak (verificado com a chave pública do JWKS).
// Regra de ouro: o algoritmo aceito é FIXO por função. Nunca se confia no "alg" do token
// para escolher como verificar (isso bloqueia "alg: none" e a confusão RS256/HS256).

export type Claims = Record<string, unknown>;

export interface Jwk {
  kty: string;
  kid?: string;
  use?: string;
  n?: string;
  e?: string;
}

const b64 = (v: Buffer | string) => Buffer.from(v).toString("base64url");

function lerJson(segmento: string): Claims | null {
  try {
    const v: unknown = JSON.parse(Buffer.from(segmento, "base64url").toString("utf8"));
    return v && typeof v === "object" && !Array.isArray(v) ? (v as Claims) : null;
  } catch {
    return null;
  }
}

export function assinarHS256(payload: Claims, segredo: string): string {
  const h = b64(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const p = b64(JSON.stringify(payload));
  const s = createHmac("sha256", segredo).update(`${h}.${p}`).digest("base64url");
  return `${h}.${p}.${s}`;
}

// Devolve o conteúdo se a assinatura for válida e o token não tiver expirado; senão null.
export function verificarHS256(token: string, segredo: string, agoraMs: number = Date.now()): Claims | null {
  const partes = token.split(".");
  if (partes.length !== 3) return null;
  const [h, p, s] = partes;

  if (lerJson(h)?.alg !== "HS256") return null;
  const esperado = createHmac("sha256", segredo).update(`${h}.${p}`).digest();
  const recebido = Buffer.from(s, "base64url");
  if (recebido.length !== esperado.length || !timingSafeEqual(recebido, esperado)) return null;

  const payload = lerJson(p);
  if (!payload || typeof payload.exp !== "number" || payload.exp * 1000 <= agoraMs) return null;
  return payload;
}

// Verifica só a ASSINATURA de um token RS256 contra as chaves públicas informadas.
export function verificarRS256(token: string, chaves: Jwk[]): { header: Claims; payload: Claims } | null {
  const partes = token.split(".");
  if (partes.length !== 3) return null;
  const [h, p, s] = partes;

  const header = lerJson(h);
  const payload = lerJson(p);
  if (!header || !payload || header.alg !== "RS256") return null;

  const kid = typeof header.kid === "string" ? header.kid : undefined;
  const candidatas = chaves.filter(
    (k) => k.kty === "RSA" && (k.use === undefined || k.use === "sig") && (kid === undefined || k.kid === kid)
  );

  for (const jwk of candidatas) {
    try {
      const chave = createPublicKey({ key: jwk, format: "jwk" } as unknown as Parameters<typeof createPublicKey>[0]);
      if (verificarAssinatura("sha256", Buffer.from(`${h}.${p}`), chave, Buffer.from(s, "base64url"))) {
        return { header, payload };
      }
    } catch {
      // chave inválida: tenta a próxima
    }
  }
  return null;
}

export interface ExigenciasIdToken {
  issuer: string;
  clientId: string;
  nonce: string;
  agoraMs?: number;
  toleranciaS?: number;
}

// Confere as claims obrigatórias do OIDC. Devolve null se estiver tudo certo ou o motivo da recusa.
export function validarClaimsIdToken(c: Claims, e: ExigenciasIdToken): string | null {
  const agora = Math.floor((e.agoraMs ?? Date.now()) / 1000);
  const tol = e.toleranciaS ?? 60;

  if (c.iss !== e.issuer) return "iss";
  const aud = Array.isArray(c.aud) ? c.aud : [c.aud];
  if (!aud.includes(e.clientId)) return "aud";
  if (aud.length > 1 && c.azp !== e.clientId) return "azp";
  if (typeof c.exp !== "number" || c.exp + tol <= agora) return "exp";
  if (typeof c.iat === "number" && c.iat - tol > agora) return "iat";
  if (typeof c.nonce !== "string" || c.nonce !== e.nonce) return "nonce";
  if (typeof c.sub !== "string" || c.sub === "") return "sub";
  return null;
}
