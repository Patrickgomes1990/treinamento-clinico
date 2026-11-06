import { db } from "./db";
import type { Tentativa } from "./types";

// Registro de treinamento (rastreabilidade): quem, qual módulo e versão,
// quando, com quais respostas e qual resultado. Nunca se apaga nem se edita:
// só se acrescentam linhas.

export interface NovaTentativa {
  userId: string;
  companyId: string | null;
  moduloId: string;
  moduloVersao: string;
  nota: number;
  acertos: number;
  total: number;
  aprovado: boolean;
  respostas: number[];
}

export function registrarTentativa(t: NovaTentativa): void {
  db()
    .prepare(
      `INSERT INTO tentativas
        (user_id, company_id, modulo_id, modulo_versao, nota, acertos, total, aprovado, respostas, criado_em)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      t.userId,
      t.companyId,
      t.moduloId,
      t.moduloVersao,
      t.nota,
      t.acertos,
      t.total,
      t.aprovado ? 1 : 0,
      JSON.stringify(t.respostas),
      new Date().toISOString()
    );
}

function paraTentativa(r: Record<string, unknown>): Tentativa & { userId: string } {
  return {
    userId: String(r.user_id),
    moduloId: String(r.modulo_id),
    nota: Number(r.nota),
    aprovado: Number(r.aprovado) === 1,
    criadoEm: String(r.criado_em),
  };
}

export function tentativasDoUsuario(userId: string): Tentativa[] {
  return db()
    .prepare("SELECT user_id, modulo_id, nota, aprovado, criado_em FROM tentativas WHERE user_id = ? ORDER BY id")
    .all(userId)
    .map(paraTentativa);
}

export function tentativasDeUsuarios(userIds: string[]): Map<string, Tentativa[]> {
  const mapa = new Map<string, Tentativa[]>();
  if (userIds.length === 0) return mapa;
  const marcas = userIds.map(() => "?").join(",");
  const linhas = db()
    .prepare(
      `SELECT user_id, modulo_id, nota, aprovado, criado_em FROM tentativas WHERE user_id IN (${marcas}) ORDER BY id`
    )
    .all(...userIds)
    .map(paraTentativa);
  for (const l of linhas) {
    const lista = mapa.get(l.userId) ?? [];
    lista.push(l);
    mapa.set(l.userId, lista);
  }
  return mapa;
}
