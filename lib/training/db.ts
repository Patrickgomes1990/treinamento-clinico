import { mkdirSync } from "node:fs";
import path from "node:path";

// Banco SQLite embutido no Node (node:sqlite): zero dependências, zero custo.
// Carregado por process.getBuiltinModule para o empacotador do Next.js não interferir.
// Na Fase 4 (Supabase/PostgreSQL) só este arquivo e tentativas.ts mudam.

interface Stmt {
  run(...p: unknown[]): unknown;
  all(...p: unknown[]): Record<string, unknown>[];
  get(...p: unknown[]): Record<string, unknown> | undefined;
}
export interface Db {
  exec(sql: string): void;
  prepare(sql: string): Stmt;
}
type Sqlite = { DatabaseSync: new (file: string) => Db };

const SCHEMA = `
CREATE TABLE IF NOT EXISTS tentativas (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id        TEXT    NOT NULL,
  company_id     TEXT,
  modulo_id      TEXT    NOT NULL,
  modulo_versao  TEXT    NOT NULL,
  nota           INTEGER NOT NULL,
  acertos        INTEGER NOT NULL,
  total          INTEGER NOT NULL,
  aprovado       INTEGER NOT NULL,
  respostas      TEXT    NOT NULL,
  criado_em      TEXT    NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_tentativas_user ON tentativas (user_id, modulo_id);
`;

const g = globalThis as unknown as { __treinoDb?: Db };

export function db(): Db {
  if (g.__treinoDb) return g.__treinoDb;

  const arquivo = process.env.DB_FILE ?? path.join(process.cwd(), "data", "app.db");
  if (arquivo !== ":memory:") mkdirSync(path.dirname(arquivo), { recursive: true });

  const sqlite = (process as unknown as { getBuiltinModule(id: string): Sqlite }).getBuiltinModule("node:sqlite");
  const conexao = new sqlite.DatabaseSync(arquivo);
  conexao.exec("PRAGMA journal_mode = WAL;");
  conexao.exec(SCHEMA);

  g.__treinoDb = conexao;
  return conexao;
}
