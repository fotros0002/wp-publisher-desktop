import { randomUUID } from 'node:crypto'
import { safeStorage } from 'electron'
import { z } from 'zod'
import { getDatabase } from './database'

const credentialsSchema = z.object({
  username: z.string().trim().max(200).optional().default(''),
  password: z.string().max(2000).optional().default(''),
  consumerKey: z.string().max(500).optional().default(''),
  consumerSecret: z.string().max(500).optional().default('')
}).strict()

export const siteInputSchema = z.object({
  name: z.string().trim().min(1).max(100),
  url: z.string().trim().url().max(500),
  platform: z.enum(['wordpress', 'woocommerce']),
  credentials: credentialsSchema
}).strict()

export type SiteInput = z.infer<typeof siteInputSchema>
export type SiteSummary = {
  id: string
  name: string
  url: string
  platform: 'wordpress' | 'woocommerce'
  createdAt: string
  updatedAt: string
}

function encryptCredentials(credentials: SiteInput['credentials']): string {
  if (!safeStorage.isEncryptionAvailable()) {
    throw new Error('Secure credential storage is unavailable on this device.')
  }
  return safeStorage.encryptString(JSON.stringify(credentials)).toString('base64')
}

function mapSite(row: Record<string, unknown>): SiteSummary {
  return {
    id: String(row.id),
    name: String(row.name),
    url: String(row.url),
    platform: row.platform as SiteSummary['platform'],
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at)
  }
}

export function listSites(): SiteSummary[] {
  const rows = getDatabase().prepare(
    'SELECT id, name, url, platform, created_at, updated_at FROM sites ORDER BY updated_at DESC'
  ).all() as Record<string, unknown>[]
  return rows.map(mapSite)
}

export function saveSite(input: unknown): SiteSummary {
  const parsed = siteInputSchema.parse(input)
  const db = getDatabase()
  const now = new Date().toISOString()
  const id = randomUUID()
  const encrypted = encryptCredentials(parsed.credentials)

  db.prepare(`
    INSERT INTO sites (id, name, url, platform, credentials_encrypted, created_at, updated_at)
    VALUES (@id, @name, @url, @platform, @credentials, @now, @now)
  `).run({
    id, name: parsed.name, url: parsed.url.endsWith('/') ? parsed.url.slice(0, -1) : parsed.url,
    platform: parsed.platform, credentials: encrypted, now
  })

  return listSites().find(site => site.id === id)!
}

export function removeSite(id: unknown): { success: true } {
  const validId = z.string().uuid().parse(id)
  const result = getDatabase().prepare('DELETE FROM sites WHERE id = ?').run(validId)
  if (result.changes === 0) throw new Error('Site not found.')
  return { success: true }
}
