import { mkdirSync } from "node:fs";
import path from "node:path";
import { users as usuariosDeExemplo } from "../../data/mock-db";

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

CREATE TABLE IF NOT EXISTS usuarios (
  id            TEXT PRIMARY KEY,
  nome          TEXT NOT NULL,
  email         TEXT NOT NULL,
  papel         TEXT NOT NULL,
  empresa_id    TEXT,
  criado_em     TEXT NOT NULL,
  ultimo_acesso TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS ia_interacoes (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id        TEXT    NOT NULL,
  company_id     TEXT,
  criado_em      TEXT    NOT NULL,
  dia            TEXT    NOT NULL,
  mes            TEXT    NOT NULL,
  modo           TEXT    NOT NULL,
  modelo         TEXT,
  pergunta       TEXT    NOT NULL,
  resposta       TEXT,
  fontes         TEXT,
  tokens_entrada INTEGER,
  tokens_saida   INTEGER,
  ok             INTEGER NOT NULL,
  motivo         TEXT
);
CREATE INDEX IF NOT EXISTS idx_ia_usuario_dia ON ia_interacoes (user_id, dia);
CREATE INDEX IF NOT EXISTS idx_ia_empresa_mes ON ia_interacoes (company_id, mes);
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

  // No login simulado, os 7 usuários de exemplo já existem. Com o Keycloak (AUTH_MODE=oidc)
  // os usuários entram no primeiro login, então nada de exemplo é criado.
  if (process.env.AUTH_MODE !== "oidc") {
    const agora = new Date().toISOString();
    const inserir = conexao.prepare(
      "INSERT OR IGNORE INTO usuarios (id, nome, email, papel, empresa_id, criado_em, ultimo_acesso) VALUES (?, ?, ?, ?, ?, ?, ?)"
    );
    for (const u of usuariosDeExemplo) inserir.run(u.id, u.name, u.email, u.role, u.companyId, agora, agora);
  }

  g.__treinoDb = conexao;
  return conexao;
}
