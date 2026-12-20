// Adaptador SQLite Local -> Interface compatível 100% com Cloudflare D1 (env.DB)
// Usa node:sqlite nativo (sem dependências externas).
import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const DEFAULT_DB_PATH = path.resolve(__dirname, "data", "streampix.db");
export const SETUP_SQL_PATH = path.resolve(__dirname, "database", "setup.sql");

function wrapD1Statement(sqliteDb, sql, boundParams = []) {
  return {
    bind(...params) {
      return wrapD1Statement(sqliteDb, sql, params);
    },
    async first(columnName) {
      const stmt = sqliteDb.prepare(sql);
      const row = stmt.get(...boundParams) ?? null;
      if (!row) return null;
      return columnName ? row[columnName] ?? null : row;
    },
    async all() {
      const stmt = sqliteDb.prepare(sql);
      const results = stmt.all(...boundParams);
      return { success: true, results };
    },
    async run() {
      const stmt = sqliteDb.prepare(sql);
      const info = stmt.run(...boundParams);
      return {
        success: true,
        meta: {
          changes: Number(info?.changes || 0),
          last_row_id: Number(info?.lastInsertRowid || 0)
        }
      };
    }
  };
}

let cachedAdapter = null;

export function createLocalD1Adapter(dbPath = process.env.STREAMPIX_DB_PATH || DEFAULT_DB_PATH) {
  fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  const sqliteDb = new DatabaseSync(dbPath);
  sqliteDb.exec("PRAGMA journal_mode = WAL;");
  sqliteDb.exec("PRAGMA foreign_keys = ON;");
  sqliteDb.exec("PRAGMA busy_timeout = 5000;");

  // Aplica o arquivo SQL mestre automaticamente no boot do servidor local
  if (fs.existsSync(SETUP_SQL_PATH)) {
    const setupSql = fs.readFileSync(SETUP_SQL_PATH, "utf8");
    sqliteDb.exec(setupSql);
  }

  // Migração automática: remove CHECK constraint legado em widgets.widget_type (para aceitar donation_screen / dynamic_ad)
  try {
    const wRow = sqliteDb.prepare("SELECT sql FROM sqlite_master WHERE type='table' AND name='widgets'").get();
    if (wRow?.sql && /CHECK\s*\(/i.test(wRow.sql)) {
      sqliteDb.exec("PRAGMA foreign_keys=OFF;");
      sqliteDb.exec("BEGIN TRANSACTION;");
      sqliteDb.exec(`CREATE TABLE widgets_migrated (
        id           TEXT PRIMARY KEY,
        user_id      TEXT REFERENCES users(id) ON DELETE CASCADE,
        widget_type  TEXT NOT NULL,
        name         TEXT NOT NULL,
        config_json  TEXT NOT NULL,
        is_active    INTEGER NOT NULL DEFAULT 1,
        created_at   TEXT NOT NULL DEFAULT (datetime('now')),
        updated_at   TEXT NOT NULL DEFAULT (datetime('now'))
      );`);
      sqliteDb.exec("INSERT INTO widgets_migrated (id, user_id, widget_type, name, config_json, is_active, created_at, updated_at) SELECT id, user_id, widget_type, name, config_json, is_active, created_at, updated_at FROM widgets;");
      sqliteDb.exec("DROP TABLE widgets;");
      sqliteDb.exec("ALTER TABLE widgets_migrated RENAME TO widgets;");
      sqliteDb.exec("CREATE INDEX IF NOT EXISTS idx_widgets_user_id ON widgets(user_id);");
      sqliteDb.exec("COMMIT;");
      sqliteDb.exec("PRAGMA foreign_keys=ON;");
    }
  } catch {
    try { sqliteDb.exec("ROLLBACK;"); } catch {}
    try { sqliteDb.exec("PRAGMA foreign_keys=ON;"); } catch {}
  }

  return {
    __driver: "local-sqlite",
    __dbPath: dbPath,
    prepare(sql) {
      return wrapD1Statement(sqliteDb, sql, []);
    },
    async exec(sql) {
      sqliteDb.exec(sql);
      return { success: true };
    },
    async batch(statements = []) {
      const results = [];
      sqliteDb.exec("BEGIN");
      try {
        for (const stmt of statements) {
          results.push(await stmt.all());
        }
        sqliteDb.exec("COMMIT");
      } catch (err) {
        sqliteDb.exec("ROLLBACK");
        throw err;
      }
      return results;
    },
    close() {
      sqliteDb.close();
    }
  };
}

export function getLocalDatabase() {
  if (!cachedAdapter) {
    cachedAdapter = createLocalD1Adapter();
  }
  return cachedAdapter;
}
