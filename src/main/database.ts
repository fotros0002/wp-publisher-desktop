import Database from 'better-sqlite3'
import { app } from 'electron'
import { join } from 'node:path'

let database: Database.Database | undefined

export function getDatabase(): Database.Database {
  if (database) return database

  const dbPath = join(app.getPath('userData'), 'wp-publisher.sqlite')
  database = new Database(dbPath)
  database.pragma('journal_mode = WAL')
  database.pragma('foreign_keys = ON')
  database.exec(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      version INTEGER PRIMARY KEY,
      applied_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS sites (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      url TEXT NOT NULL,
      platform TEXT NOT NULL CHECK (platform IN ('wordpress', 'woocommerce')),
      credentials_encrypted TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_sites_updated_at ON sites(updated_at DESC);
  `)

  database.prepare('INSERT OR IGNORE INTO schema_migrations (version) VALUES (?)').run(1)
  return database
}

export function closeDatabase(): void {
  database?.close()
  database = undefined
}
