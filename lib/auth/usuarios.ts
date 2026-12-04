import { db } from "../training/db";
import type { Role, User } from "./types";

// Usuários conhecidos da plataforma. Entram no primeiro login (provisionamento "just-in-time")
// e são atualizados a cada acesso com o que o Keycloak informa (perfil e empresa).

function paraUsuario(r: Record<string, unknown>): User {
  return {
    id: String(r.id),
    name: String(r.nome),
    email: String(r.email),
    role: String(r.papel) as Role,
    companyId: r.empresa_id === null || r.empresa_id === undefined ? null : String(r.empresa_id),
  };
}

export function registrarUsuario(u: User): void {
  const agora = new Date().toISOString();
  db()
    .prepare(
      `INSERT INTO usuarios (id, nome, email, papel, empresa_id, criado_em, ultimo_acesso)
       VALUES (?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET
         nome = excluded.nome, email = excluded.email, papel = excluded.papel,
         empresa_id = excluded.empresa_id, ultimo_acesso = excluded.ultimo_acesso`
    )
    .run(u.id, u.name, u.email, u.role, u.companyId, agora, agora);
}

export function buscarUsuario(id: string): User | null {
  const r = db().prepare("SELECT * FROM usuarios WHERE id = ?").get(id);
  return r ? paraUsuario(r) : null;
}

export function listarUsuarios(): User[] {
  return db().prepare("SELECT * FROM usuarios ORDER BY nome").all().map(paraUsuario);
}
