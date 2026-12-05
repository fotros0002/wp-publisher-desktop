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

function normalizeUrl(value: string): string {
  const parsed = new URL(value)
  if (!['http:', 'https:'].includes(parsed.protocol)) throw new Error('Only HTTP and HTTPS website addresses are supported.')
  if (parsed.protocol !== 'https:' && !['localhost', '127.0.0.1', '[::1]'].includes(parsed.hostname)) {
    throw new Error('For security, public websites must use HTTPS. HTTP is allowed only for localhost testing.')
  }
  if (parsed.username || parsed.password) throw new Error('Do not include credentials in the website address.')
  return parsed.toString().replace(/\/$/, '')
}

function encryptCredentials(credentials: SiteInput['credentials']): string {
  if (!safeStorage.isEncryptionAvailable()) throw new Error('Secure credential storage is unavailable on this device.')
  return safeStorage.encryptString(JSON.stringify(credentials)).toString('base64')
}

function mapSite(row: Record<string, unknown>): SiteSummary {
  return {
    id: String(row.id), name: String(row.name), url: String(row.url),
    platform: row.platform as SiteSummary['platform'],
    createdAt: String(row.created_at), updatedAt: String(row.updated_at)
  }
}

export function listSites(): SiteSummary[] {
  const rows = getDatabase().prepare(
    'SELECT id, name, url, platform, created_at, updated_at FROM sites ORDER BY updated_at DESC'
  ).all() as Record<string, unknown>[]
  return rows.map(mapSite)
}

export async function testSiteConnection(input: unknown): Promise<{ ok: true; message: string; siteName: string }> {
  const parsed = siteInputSchema.parse(input)
  const baseUrl = normalizeUrl(parsed.url)
  const authValue = parsed.platform === 'woocommerce'
    ? `${parsed.credentials.consumerKey}:${parsed.credentials.consumerSecret}`
    : `${parsed.credentials.username}:${parsed.credentials.password.replace(/\s+/g, ' ').trim()}`
  if (authValue.startsWith(':') || authValue.endsWith(':')) {
    throw new Error(parsed.platform === 'woocommerce'
      ? 'Enter both WooCommerce API key and secret.'
      : 'Enter the WordPress username and application password.')
  }
  const endpoint = parsed.platform === 'woocommerce'
    ? `${baseUrl}/wp-json/wc/v3/products?per_page=1`
    : `${baseUrl}/wp-json/wp/v2/users/me?context=edit`
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 12000)
  try {
    const response = await fetch(endpoint, {
      method: 'GET',
      headers: { Authorization: `Basic ${Buffer.from(authValue).toString('base64')}`, Accept: 'application/json' },
      signal: controller.signal,
      redirect: 'error'
    })
    if (!response.ok) {
      if (response.status === 401 || response.status === 403) {
        throw new Error('Login failed or the API key does not have the required permissions. Check the credentials and try again.')
      }
      if (response.status === 404) throw new Error('The API address was not found. Check the website URL and WordPress REST API availability.')
      throw new Error(`The website returned HTTP ${response.status}. Please try again or contact the website administrator.`)
    }
    const data: unknown = await response.json()
    const siteName = parsed.platform === 'woocommerce'
      ? parsed.name
      : typeof data === 'object' && data !== null && 'name' in data && typeof data.name === 'string'
        ? data.name : parsed.name
    return { ok: true, message: 'Connection and API authentication successful.', siteName }
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') throw new Error('Connection timed out. Check the internet connection and website address.')
    if (error instanceof Error) throw error
    throw new Error('Could not connect to the website.')
  } finally {
    clearTimeout(timeout)
  }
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
    id, name: parsed.name, url: normalizeUrl(parsed.url),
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
