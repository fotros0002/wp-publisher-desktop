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

    CREATE TABLE IF NOT EXISTS credential_profiles (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      credentials_encrypted TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_credential_profiles_updated_at ON credential_profiles(updated_at DESC);
  `)

  database.exec(`
    CREATE TABLE IF NOT EXISTS products (
      id TEXT PRIMARY KEY,
      site_id TEXT NOT NULL REFERENCES sites(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      short_description TEXT NOT NULL DEFAULT '',
      sku TEXT NOT NULL DEFAULT '',
      regular_price TEXT NOT NULL DEFAULT '',
      sale_price TEXT NOT NULL DEFAULT '',
      is_virtual INTEGER NOT NULL DEFAULT 0,
      is_downloadable INTEGER NOT NULL DEFAULT 0,
      download_file_path TEXT NOT NULL DEFAULT '',
      category_ids_json TEXT NOT NULL DEFAULT '[]',
      image_url TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'queued', 'published', 'needs_attention')),
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_products_updated_at ON products(updated_at DESC);
    CREATE TABLE IF NOT EXISTS publishing_jobs (
      id TEXT PRIMARY KEY,
      product_id TEXT NOT NULL UNIQUE REFERENCES products(id) ON DELETE CASCADE,
      site_id TEXT NOT NULL REFERENCES sites(id) ON DELETE CASCADE,
      status TEXT NOT NULL DEFAULT 'queued' CHECK (status IN ('queued', 'publishing', 'retry_wait', 'paused_offline', 'needs_attention', 'published')),
      attempts INTEGER NOT NULL DEFAULT 0,
      last_error TEXT NOT NULL DEFAULT '',
      remote_product_id TEXT NOT NULL DEFAULT '',
      remote_url TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_jobs_status_created ON publishing_jobs(status, created_at);
  `)

  database.exec(`
    CREATE TABLE IF NOT EXISTS product_categories (
      site_id TEXT NOT NULL REFERENCES sites(id) ON DELETE CASCADE,
      category_id INTEGER NOT NULL,
      name TEXT NOT NULL,
      parent INTEGER NOT NULL DEFAULT 0,
      product_count INTEGER NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL,
      PRIMARY KEY (site_id, category_id)
    );
    CREATE INDEX IF NOT EXISTS idx_product_categories_name ON product_categories(site_id, name);
  `)

  const productColumns = database.prepare('PRAGMA table_info(products)').all() as Array<{ name: string }>
  if (!productColumns.some(column => column.name === 'category_ids_json')) {
    database.exec("ALTER TABLE products ADD COLUMN category_ids_json TEXT NOT NULL DEFAULT '[]'")
  }
  if (!productColumns.some(column => column.name === 'image_url')) {
    database.exec("ALTER TABLE products ADD COLUMN image_url TEXT NOT NULL DEFAULT ''")
  }
  if (!productColumns.some(column => column.name === 'download_media_url')) {
    database.exec("ALTER TABLE products ADD COLUMN download_media_url TEXT NOT NULL DEFAULT ''")
  }
  if (!productColumns.some(column => column.name === 'product_files_json')) {
    database.exec("ALTER TABLE products ADD COLUMN product_files_json TEXT NOT NULL DEFAULT '[]'")
  }
  if (!productColumns.some(column => column.name === 'seo_title')) database.exec("ALTER TABLE products ADD COLUMN seo_title TEXT NOT NULL DEFAULT ''")
  if (!productColumns.some(column => column.name === 'seo_description')) database.exec("ALTER TABLE products ADD COLUMN seo_description TEXT NOT NULL DEFAULT ''")
  if (!productColumns.some(column => column.name === 'focus_keyword')) database.exec("ALTER TABLE products ADD COLUMN focus_keyword TEXT NOT NULL DEFAULT ''")
  if (!productColumns.some(column => column.name === 'product_slug')) database.exec("ALTER TABLE products ADD COLUMN product_slug TEXT NOT NULL DEFAULT ''")
  if (!productColumns.some(column => column.name === 'product_tags')) database.exec("ALTER TABLE products ADD COLUMN product_tags TEXT NOT NULL DEFAULT ''")
  if (!productColumns.some(column => column.name === 'seo_plugin')) database.exec("ALTER TABLE products ADD COLUMN seo_plugin TEXT NOT NULL DEFAULT 'both'")
  database.prepare('INSERT OR IGNORE INTO schema_migrations (version) VALUES (?)').run(10)

  database.prepare('INSERT OR IGNORE INTO schema_migrations (version) VALUES (?)').run(1)
  database.prepare('INSERT OR IGNORE INTO schema_migrations (version) VALUES (?)').run(2)
  database.prepare('INSERT OR IGNORE INTO schema_migrations (version) VALUES (?)').run(3)
  const jobColumns = database.prepare('PRAGMA table_info(publishing_jobs)').all() as Array<{ name: string }>
  if (!jobColumns.some(column => column.name === 'next_attempt_at')) {
    database.exec('ALTER TABLE publishing_jobs ADD COLUMN next_attempt_at TEXT')
  }
  database.exec(`
    CREATE TABLE IF NOT EXISTS site_health_checks (
      id TEXT PRIMARY KEY,
      site_id TEXT NOT NULL REFERENCES sites(id) ON DELETE CASCADE,
      checked_at TEXT NOT NULL,
      ok INTEGER NOT NULL,
      latency_ms INTEGER NOT NULL,
      http_status INTEGER,
      message TEXT NOT NULL DEFAULT ''
    );
    CREATE INDEX IF NOT EXISTS idx_health_site_checked ON site_health_checks(site_id, checked_at DESC);
  `)
  database.prepare('INSERT OR IGNORE INTO schema_migrations (version) VALUES (?)').run(5)
  database.prepare('INSERT OR IGNORE INTO schema_migrations (version) VALUES (?)').run(6)
  database.prepare('INSERT OR IGNORE INTO schema_migrations (version) VALUES (?)').run(7)
  const healthColumns = database.prepare('PRAGMA table_info(site_health_checks)').all() as Array<{ name: string }>
  if (!healthColumns.some(column => column.name === 'api_ok')) database.exec('ALTER TABLE site_health_checks ADD COLUMN api_ok INTEGER')
  if (!healthColumns.some(column => column.name === 'api_http_status')) database.exec('ALTER TABLE site_health_checks ADD COLUMN api_http_status INTEGER')
  if (!healthColumns.some(column => column.name === 'api_message')) database.exec("ALTER TABLE site_health_checks ADD COLUMN api_message TEXT NOT NULL DEFAULT ''")

  database.exec(`
    CREATE TABLE IF NOT EXISTS product_media_uploads (
      site_id TEXT NOT NULL REFERENCES sites(id) ON DELETE CASCADE,
      local_id TEXT NOT NULL,
      remote_media_id INTEGER NOT NULL,
      remote_url TEXT NOT NULL,
      uploaded_at TEXT NOT NULL,
      PRIMARY KEY (site_id, local_id)
    );
  `)
  database.prepare('INSERT OR IGNORE INTO schema_migrations (version) VALUES (?)').run(8)
  database.prepare('INSERT OR IGNORE INTO schema_migrations (version) VALUES (?)').run(9)
  return database
}

export function closeDatabase(): void {
  database?.close()
  database = undefined
}
