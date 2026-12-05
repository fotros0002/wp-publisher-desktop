import { randomUUID } from 'node:crypto'
import { safeStorage } from 'electron'
import { z } from 'zod'
import { getDatabase } from './database'

const credentialsSchema = z.object({
  username: z.string().trim().min(1).max(200),
  password: z.string().min(1).max(2000),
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
  const wpAuth = `${parsed.credentials.username}:${parsed.credentials.password.replace(/\s+/g, ' ').trim()}`
  const wcAuth = `${parsed.credentials.consumerKey}:${parsed.credentials.consumerSecret}`
  if (parsed.platform === 'woocommerce' && (!parsed.credentials.consumerKey || !parsed.credentials.consumerSecret)) {
    throw new Error('Enter both WooCommerce API key and secret.')
  }
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 15000)
  try {
    const wpResponse = await fetch(`${baseUrl}/wp-json/wp/v2/users/me?context=edit`, {
      method: 'GET',
      headers: { Authorization: `Basic ${Buffer.from(wpAuth).toString('base64')}`, Accept: 'application/json' },
      signal: controller.signal, redirect: 'error'
    })
    if (!wpResponse.ok) {
      if (wpResponse.status === 401 || wpResponse.status === 403) throw new Error('WordPress username or Application Password is invalid, or the account lacks REST API access.')
      if (wpResponse.status === 404) throw new Error('WordPress REST API endpoint was not found. Check the website URL.')
      throw new Error(`WordPress authentication failed (HTTP ${wpResponse.status}).`)
    }
    const wpUser: unknown = await wpResponse.json()
    if (parsed.platform === 'woocommerce') {
      const wcResponse = await fetch(`${baseUrl}/wp-json/wc/v3/products?per_page=1`, {
        method: 'GET',
        headers: { Authorization: `Basic ${Buffer.from(wcAuth).toString('base64')}`, Accept: 'application/json' },
        signal: controller.signal, redirect: 'error'
      })
      if (!wcResponse.ok) {
        if (wcResponse.status === 401 || wcResponse.status === 403) throw new Error('WooCommerce API key is invalid or does not have the required permissions.')
        throw new Error(`WooCommerce API check failed (HTTP ${wcResponse.status}).`)
      }
    }
    const siteName = typeof wpUser === 'object' && wpUser !== null && 'name' in wpUser && typeof wpUser.name === 'string'
      ? wpUser.name : parsed.name
    return { ok: true, message: 'WordPress Application Password and API authentication successful.', siteName }
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') throw new Error('Connection timed out. Check the internet connection and website address.')
    if (error instanceof Error) throw error
    throw new Error('Could not connect to the website.')
  } finally { clearTimeout(timeout) }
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

export function getSiteCredentials(idInput: unknown): SiteInput['credentials'] {
  const id = z.string().uuid().parse(idInput)
  const row = getDatabase().prepare('SELECT credentials_encrypted FROM sites WHERE id = ?').get(id) as { credentials_encrypted: string } | undefined
  if (!row) throw new Error('Site not found.')
  if (!safeStorage.isEncryptionAvailable()) throw new Error('Secure credential storage is unavailable on this device.')
  return JSON.parse(safeStorage.decryptString(Buffer.from(row.credentials_encrypted, 'base64'))) as SiteInput['credentials']
}

export function updateSite(input: unknown): SiteSummary {
  const value = z.object({ id: z.string().uuid(), ...siteInputSchema.shape }).strict().parse(input)
  const encrypted = encryptCredentials(value.credentials)
  const result = getDatabase().prepare(`
    UPDATE sites SET name=@name, url=@url, platform=@platform, credentials_encrypted=@credentials, updated_at=@now
    WHERE id=@id
  `).run({
    id: value.id, name: value.name, url: normalizeUrl(value.url), platform: value.platform,
    credentials: encrypted, now: new Date().toISOString()
  })
  if (!result.changes) throw new Error('Site not found.')
  return listSites().find(site => site.id === value.id)!
}

export function removeSite(id: unknown): { success: true } {
  const validId = z.string().uuid().parse(id)
  const result = getDatabase().prepare('DELETE FROM sites WHERE id = ?').run(validId)
  if (result.changes === 0) throw new Error('Site not found.')
  return { success: true }
}


export type WooProductCategory = {
  id: number
  name: string
  parent: number
  count: number
}

type StoredSiteCredentials = {
  id: string
  url: string
  platform: string
  credentials_encrypted: string
}

function getWooSiteCredentials(siteId: string): { url: string; authHeader: string } {
  const row = getDatabase().prepare(
    "SELECT id, url, platform, credentials_encrypted FROM sites WHERE id = ? AND platform = 'woocommerce'"
  ).get(siteId) as StoredSiteCredentials | undefined
  if (!row) throw new Error('Choose a connected WooCommerce website first.')
  if (!safeStorage.isEncryptionAvailable()) throw new Error('Secure credential storage is unavailable on this device.')
  const credentials = JSON.parse(safeStorage.decryptString(Buffer.from(row.credentials_encrypted, 'base64'))) as SiteInput['credentials']
  if (!credentials.consumerKey || !credentials.consumerSecret) throw new Error('WooCommerce API credentials are missing.')
  return {
    url: row.url,
    authHeader: `Basic ${Buffer.from(`${credentials.consumerKey}:${credentials.consumerSecret}`).toString('base64')}`
  }
}

async function requestWooCategories(siteId: string, search: string, page: number, perPage: number): Promise<WooProductCategory[]> {
  const { url, authHeader } = getWooSiteCredentials(siteId)
  const endpoint = new URL(`${url}/wp-json/wc/v3/products/categories`)
  if (search) endpoint.searchParams.set('search', search)
  endpoint.searchParams.set('page', String(page))
  endpoint.searchParams.set('per_page', String(perPage))
  endpoint.searchParams.set('orderby', 'name')
  endpoint.searchParams.set('order', 'asc')
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 15000)
  try {
    const response = await fetch(endpoint, {
      headers: { Authorization: authHeader, Accept: 'application/json' },
      signal: controller.signal,
      redirect: 'error'
    })
    if (!response.ok) {
      if (response.status === 401 || response.status === 403) throw new Error('WooCommerce rejected category access. Check that the REST API key has Read permission.')
      throw new Error(`WooCommerce category request failed (HTTP ${response.status}).`)
    }
    const payload: unknown = await response.json()
    if (!Array.isArray(payload)) throw new Error('WooCommerce returned an invalid category response.')
    return payload.map((item): WooProductCategory => {
      if (typeof item !== 'object' || item === null || !('id' in item) || !('name' in item)) {
        throw new Error('WooCommerce returned an invalid category item.')
      }
      const row = item as { id: number; name: string; parent?: number; count?: number }
      return { id: Number(row.id), name: String(row.name), parent: Number(row.parent || 0), count: Number(row.count || 0) }
    }).filter(category => Number.isSafeInteger(category.id) && category.id > 0)
  } finally {
    clearTimeout(timeout)
  }
}

function cacheWooCategories(siteId: string, categories: WooProductCategory[]): void {
  const db = getDatabase()
  const now = new Date().toISOString()
  const insert = db.prepare(`
    INSERT INTO product_categories (site_id, category_id, name, parent, product_count, updated_at)
    VALUES (@siteId, @id, @name, @parent, @count, @now)
    ON CONFLICT(site_id, category_id) DO UPDATE SET
      name = excluded.name, parent = excluded.parent,
      product_count = excluded.product_count, updated_at = excluded.updated_at
  `)
  const transaction = db.transaction((items: WooProductCategory[]) => {
    for (const item of items) insert.run({ siteId, ...item, now })
  })
  transaction(categories)
}

export async function syncWooProductCategories(siteIdInput: unknown): Promise<{ count: number }> {
  const siteId = z.string().uuid().parse(siteIdInput)
  const all: WooProductCategory[] = []
  for (let page = 1; page <= 100; page += 1) {
    const batch = await requestWooCategories(siteId, '', page, 100)
    all.push(...batch)
    if (batch.length < 100) break
  }
  cacheWooCategories(siteId, all)
  return { count: all.length }
}

export async function createWooProductCategory(siteIdInput: unknown, nameInput: unknown, parentInput: unknown): Promise<WooProductCategory> {
  const siteId = z.string().uuid().parse(siteIdInput)
  const name = z.string().trim().min(1).max(100).parse(nameInput)
  const parent = z.number().int().min(0).parse(parentInput)
  const { url, authHeader } = getWooSiteCredentials(siteId)
  const response = await fetch(`${url}/wp-json/wc/v3/products/categories`, {
    method: 'POST',
    headers: { Authorization: authHeader, Accept: 'application/json', 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, parent }),
    redirect: 'error',
    signal: AbortSignal.timeout(15000)
  })
  if (!response.ok) {
    const message = response.status === 401 || response.status === 403
      ? 'WooCommerce category creation requires a REST API key with Write permission.'
      : `WooCommerce category creation failed (HTTP ${response.status}).`
    throw new Error(message)
  }
  const item: unknown = await response.json()
  if (typeof item !== 'object' || item === null || !('id' in item) || !('name' in item)) {
    throw new Error('WooCommerce returned an invalid category response.')
  }
  const row = item as { id: number; name: string; parent?: number; count?: number }
  const category = { id: Number(row.id), name: String(row.name), parent: Number(row.parent || 0), count: Number(row.count || 0) }
  cacheWooCategories(siteId, [category])
  return category
}

export function listCachedWooProductCategories(siteIdInput: unknown): WooProductCategory[] {
  const siteId = z.string().uuid().parse(siteIdInput)
  return getDatabase().prepare(`
    SELECT category_id AS id, name, parent, product_count AS count
    FROM product_categories WHERE site_id = ? ORDER BY name COLLATE NOCASE
  `).all(siteId) as WooProductCategory[]
}

export async function searchWooProductCategories(siteIdInput: unknown, queryInput: unknown): Promise<WooProductCategory[]> {
  const siteId = z.string().uuid().parse(siteIdInput)
  const query = z.string().trim().max(100).parse(queryInput)
  try {
    const categories = await requestWooCategories(siteId, query, 1, 30)
    cacheWooCategories(siteId, categories)
    return categories
  } catch (error) {
    const cached = getDatabase().prepare(`
      SELECT category_id AS id, name, parent, product_count AS count
      FROM product_categories
      WHERE site_id = ? AND name LIKE ?
      ORDER BY name COLLATE NOCASE LIMIT 30
    `).all(siteId, `%${query.replace(/[\\%_]/g, '\\$&')}%`) as WooProductCategory[]
    if (cached.length > 0 || !query) return cached
    throw error
  }
}


export type CredentialProfileSummary = { id: string; name: string; createdAt: string; updatedAt: string }

export function listCredentialProfiles(): CredentialProfileSummary[] {
  return (getDatabase().prepare('SELECT id, name, created_at, updated_at FROM credential_profiles ORDER BY updated_at DESC')
    .all() as Array<Record<string, unknown>>).map(row => ({
      id: String(row.id), name: String(row.name), createdAt: String(row.created_at), updatedAt: String(row.updated_at)
    }))
}

export function saveCredentialProfile(input: unknown): CredentialProfileSummary {
  const value = z.object({
    name: z.string().trim().min(1).max(80),
    username: z.string().trim().min(1).max(200),
    password: z.string().min(1).max(2000)
  }).strict().parse(input)
  const id = randomUUID()
  const now = new Date().toISOString()
  const credentials = encryptCredentials({ username: value.username, password: value.password, consumerKey: '', consumerSecret: '' })
  getDatabase().prepare(`INSERT INTO credential_profiles (id, name, credentials_encrypted, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?)`).run(id, value.name, credentials, now, now)
  return listCredentialProfiles().find(profile => profile.id === id)!
}

export function getCredentialProfile(idInput: unknown): { username: string; password: string } {
  const id = z.string().uuid().parse(idInput)
  const row = getDatabase().prepare('SELECT credentials_encrypted FROM credential_profiles WHERE id = ?').get(id) as { credentials_encrypted: string } | undefined
  if (!row) throw new Error('Credential profile not found.')
  if (!safeStorage.isEncryptionAvailable()) throw new Error('Secure credential storage is unavailable on this device.')
  return JSON.parse(safeStorage.decryptString(Buffer.from(row.credentials_encrypted, 'base64'))) as { username: string; password: string }
}

export function removeCredentialProfile(idInput: unknown): { success: true } {
  const id = z.string().uuid().parse(idInput)
  const result = getDatabase().prepare('DELETE FROM credential_profiles WHERE id = ?').run(id)
  if (result.changes === 0) throw new Error('Credential profile not found.')
  return { success: true }
}
