import { app, safeStorage, net } from 'electron'
import { randomUUID } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { basename, join } from 'node:path'
import { getDatabase } from './database'
import { notifyApp } from './notifications'

type JobRow = {
  id: string; product_id: string; site_id: string; status: string; attempts: number
  name: string; description: string; short_description: string; sku: string
  regular_price: string; sale_price: string; is_virtual: number; is_downloadable: number
  category_ids_json: string; image_url: string; seo_title: string; seo_description: string; focus_keyword: string; product_slug: string; product_tags: string; seo_plugin: string; download_file_path: string; download_media_url: string; product_files_json: string; remote_product_id: string
  url: string; credentials_encrypted: string; next_attempt_at: string | null
}

let workerTimer: NodeJS.Timeout | undefined
let healthTimer: NodeJS.Timeout | undefined
let running = false
let healthRunning = false
let internetReachable = net.isOnline()
let lastQueueStartNotice = 0

async function probeInternet(): Promise<boolean> {
  const previous = internetReachable
  if (!net.isOnline()) { internetReachable = false; if (previous) notifyApp({ type: 'warning', title: 'Internet connection lost', message: 'Publishing queue is paused until the connection returns.' }); return false }
  try {
    const response = await fetch('https://connectivitycheck.gstatic.com/generate_204', { signal: AbortSignal.timeout(5000), redirect: 'error' })
    internetReachable = response.status === 204 || response.ok
  } catch { internetReachable = false }
  if (previous !== internetReachable) notifyApp({ type: internetReachable ? 'success' : 'warning', title: internetReachable ? 'Internet connected' : 'Internet unavailable', message: internetReachable ? 'The publishing queue can resume.' : 'The publishing queue is waiting for internet.' })
  return internetReachable
}

function credentials(row: JobRow): { consumerKey: string; consumerSecret: string } {
  if (!safeStorage.isEncryptionAvailable()) throw new Error('Secure credential storage is unavailable.')
  const parsed = JSON.parse(safeStorage.decryptString(Buffer.from(row.credentials_encrypted, 'base64'))) as {
    consumerKey?: string; consumerSecret?: string
  }
  if (!parsed.consumerKey || !parsed.consumerSecret) throw new Error('WooCommerce API credentials are missing.')
  return { consumerKey: parsed.consumerKey, consumerSecret: parsed.consumerSecret }
}

function authHeader(row: JobRow): string {
  const value = credentials(row)
  return `Basic ${Buffer.from(`${value.consumerKey}:${value.consumerSecret}`).toString('base64')}`
}

function updateJob(id: string, status: string, error = '', extra: { remoteId?: string; remoteUrl?: string; nextAttempt?: string | null } = {}): void {
  const db = getDatabase()
  const now = new Date().toISOString()
  db.prepare(`UPDATE publishing_jobs SET status = ?, last_error = ?, updated_at = ?,
    remote_product_id = COALESCE(?, remote_product_id), remote_url = COALESCE(?, remote_url),
    next_attempt_at = ? WHERE id = ?`).run(
      status, error.slice(0, 2000), now, extra.remoteId ?? null, extra.remoteUrl ?? null,
      extra.nextAttempt === undefined ? null : extra.nextAttempt, id
    )
  if (status === 'published') {
    db.prepare("UPDATE products SET status = 'published', updated_at = ? WHERE id = (SELECT product_id FROM publishing_jobs WHERE id = ?)").run(now, id)
  } else if (status === 'needs_attention') {
    db.prepare("UPDATE products SET status = 'needs_attention', updated_at = ? WHERE id = (SELECT product_id FROM publishing_jobs WHERE id = ?)").run(now, id)
  } else {
    db.prepare("UPDATE products SET status = 'queued', updated_at = ? WHERE id = (SELECT product_id FROM publishing_jobs WHERE id = ?)").run(now, id)
  }
  if (['published', 'needs_attention', 'retry_wait'].includes(status)) {
    const item = db.prepare('SELECT p.name AS product, s.name AS site FROM publishing_jobs j JOIN products p ON p.id=j.product_id JOIN sites s ON s.id=j.site_id WHERE j.id=?').get(id) as { product: string; site: string } | undefined
    if (item) {
      if (status === 'published') notifyApp({ type: 'success', title: 'Product published', message: item.product + ' was published to ' + item.site + '.' })
      else if (status === 'needs_attention') notifyApp({ type: 'error', title: 'Publishing needs attention', message: item.product + ' on ' + item.site + ': ' + error.slice(0, 180) })
      else notifyApp({ type: 'warning', title: 'Publishing will retry', message: item.product + ' on ' + item.site + ': ' + error.slice(0, 180) })
    }
  }
}

async function wooRequest(row: JobRow, path: string, init: RequestInit = {}): Promise<Response> {
  const response = await fetch(`${row.url}/wp-json/wc/v3/${path}`, {
    ...init,
    headers: {
      Authorization: authHeader(row),
      Accept: 'application/json',
      ...(init.body ? { 'Content-Type': 'application/json' } : {}),
      ...init.headers
    },
    redirect: 'error',
    signal: AbortSignal.timeout(30000)
  })
  return response
}

function markPublished(row: JobRow, remote: { id: number; permalink?: string }): void {
  updateJob(row.id, 'published', '', { remoteId: String(remote.id), remoteUrl: remote.permalink || '', nextAttempt: null })
}

async function publishOne(row: JobRow): Promise<void> {
  const db = getDatabase()
  const now = new Date().toISOString()
  db.prepare("UPDATE publishing_jobs SET status = 'publishing', attempts = attempts + 1, updated_at = ? WHERE id = ?").run(now, row.id)

  // A deterministic SKU lets us reconcile an ambiguous timeout without creating a duplicate.
  const publishSku = row.sku.trim() || `WPP-${row.id.replace(/-/g, '').slice(0, 20)}`
  try {
    if (row.remote_product_id) {
      const existing = await wooRequest(row, `products/${encodeURIComponent(row.remote_product_id)}`)
      if (existing.ok) {
        const remote = await existing.json() as { id: number; permalink?: string }
        const updated = await wooRequest(row, `products/${remote.id}`, {
          method: 'PUT',
          body: JSON.stringify(await productPayload(row, publishSku))
        })
        if (!updated.ok) throw new Error(`WooCommerce update failed (HTTP ${updated.status}).`)
        markPublished(row, await updated.json() as { id: number; permalink?: string })
        return
      }
      if (existing.status !== 404) throw new Error(`Could not verify existing product (HTTP ${existing.status}).`)
    }

    // Reconcile before POST: a previous POST may have succeeded while its response was lost.
    const lookup = await wooRequest(row, `products?sku=${encodeURIComponent(publishSku)}&per_page=10`)
    if (!lookup.ok) throw new Error(`WooCommerce reconciliation failed (HTTP ${lookup.status}).`)
    const matches = await lookup.json() as Array<{ id: number; sku?: string; permalink?: string; meta_data?: Array<{ key: string; value: unknown }> }>
    const previous = matches.find(item => item.meta_data?.some(meta => meta.key === '_wp_publisher_job_id' && meta.value === row.id))
    if (previous) { markPublished(row, previous); return }
    if (matches.length > 0) {
      updateJob(row.id, 'needs_attention', 'SKU already exists on the store but does not belong to this publishing job. Resolve the SKU conflict before retrying.')
      return
    }

    const created = await wooRequest(row, 'products', { method: 'POST', body: JSON.stringify(await productPayload(row, publishSku)) })
    if (!created.ok) {
      const detail = await created.text().catch(() => '')
      if (created.status >= 500 || created.status === 429) throw new Error(`WooCommerce temporarily unavailable (HTTP ${created.status}). ${detail.slice(0, 500)}`)
      updateJob(row.id, 'needs_attention', `WooCommerce rejected this product (HTTP ${created.status}). ${detail.slice(0, 1200)}`)
      return
    }
    markPublished(row, await created.json() as { id: number; permalink?: string })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown publishing error'
    if (/HTTP (400|401|403|404|413)|required|missing|invalid|exceeds the .* limit/i.test(message)) {
      updateJob(row.id, 'needs_attention', message)
      return
    }
    const attempts = row.attempts + 1
    const delayMs = Math.min(60 * 60 * 1000, 15000 * (2 ** Math.min(attempts, 8))) + Math.floor(Math.random() * 5000)
    const next = new Date(Date.now() + delayMs).toISOString()
    updateJob(row.id, 'retry_wait', message, { nextAttempt: next })
  }
}

async function resolveProductFiles(row: JobRow): Promise<Array<{ name: string; file: string }>> {
  const files = JSON.parse(row.product_files_json || '[]') as Array<{ id: string; fileName: string; localPath: string; mimeType: string; remoteUrl?: string }>
  if (files.length === 0 && row.download_file_path) { const legacy = await resolveLegacyPdf(row); return legacy ? [legacy] : [] }
  if (files.length === 0) return []
  if (!safeStorage.isEncryptionAvailable()) throw new Error('Secure credential storage is unavailable.')
  const auth = JSON.parse(safeStorage.decryptString(Buffer.from(row.credentials_encrypted, 'base64'))) as { username?: string; password?: string }
  if (!auth.username || !auth.password) throw new Error('WordPress username and Application Password are required to upload product attachments.')
  const updated = [...files]
  const downloads: Array<{ name: string; file: string }> = []
  for (let index = 0; index < updated.length; index += 1) {
    const item = updated[index]; if (!item) continue
    let remoteUrl = item.remoteUrl
    if (!remoteUrl) {
      const bytes = await readFile(item.localPath)
      if (bytes.length > 100 * 1024 * 1024) throw new Error('Product attachment ' + item.fileName + ' exceeds the 100 MB limit.')
      const safeName = basename(item.fileName).replace(/[^a-zA-Z0-9._-]/g, '-')
      const response = await fetch(row.url + '/wp-json/wp/v2/media', { method: 'POST', headers: {
        Authorization: 'Basic ' + Buffer.from(auth.username + ':' + auth.password.replace(/\\s+/g, ' ').trim()).toString('base64'),
        'Content-Disposition': 'attachment; filename="' + safeName + '"', 'Content-Type': item.mimeType || 'application/octet-stream', Accept: 'application/json'
      }, body: bytes, redirect: 'error', signal: AbortSignal.timeout(60000) })
      if (!response.ok) throw new Error('WordPress attachment upload failed for ' + item.fileName + ' (HTTP ' + response.status + ').')
      const media = await response.json() as { source_url?: string }
      if (!media.source_url) throw new Error('WordPress did not return a URL for ' + item.fileName + '.')
      remoteUrl = media.source_url; updated[index] = { ...item, remoteUrl }
      getDatabase().prepare('UPDATE products SET product_files_json=?, updated_at=? WHERE id=?').run(JSON.stringify(updated), new Date().toISOString(), row.product_id)
    }
    downloads.push({ name: item.fileName, file: remoteUrl })
  }
  return downloads
}

async function resolveLegacyPdf(row: JobRow): Promise<{ name: string; file: string } | undefined> {
  if (!row.download_file_path) return undefined
  if (row.download_media_url) return { name: basename(row.download_file_path), file: row.download_media_url }
  const bytes = await readFile(row.download_file_path)
  if (bytes.length > 100 * 1024 * 1024) throw new Error('Legacy downloadable file exceeds the 100 MB limit.')
  if (!safeStorage.isEncryptionAvailable()) throw new Error('Secure credential storage is unavailable.')
  const auth = JSON.parse(safeStorage.decryptString(Buffer.from(row.credentials_encrypted, 'base64'))) as { username?: string; password?: string }
  if (!auth.username || !auth.password) throw new Error('WordPress username and Application Password are required to upload the downloadable file.')
  const fileName = basename(row.download_file_path).replace(/[^a-zA-Z0-9._-]/g, '-')
  const uploaded = await fetch(row.url + '/wp-json/wp/v2/media', { method: 'POST', headers: {
    Authorization: 'Basic ' + Buffer.from(auth.username + ':' + auth.password.replace(/\\s+/g, ' ').trim()).toString('base64'),
    'Content-Disposition': 'attachment; filename="' + fileName + '"', 'Content-Type': 'application/pdf', Accept: 'application/json'
  }, body: bytes, redirect: 'error', signal: AbortSignal.timeout(60000) })
  if (!uploaded.ok) throw new Error('WordPress legacy PDF upload failed (HTTP ' + uploaded.status + ').')
  const media = await uploaded.json() as { source_url?: string }
  if (!media.source_url) throw new Error('WordPress did not return a downloadable media URL.')
  getDatabase().prepare('UPDATE products SET download_media_url=?, updated_at=? WHERE id=?').run(media.source_url, new Date().toISOString(), row.product_id)
  return { name: basename(row.download_file_path), file: media.source_url }
}
const localMediaPattern = /wp-local-media:\/\/([0-9a-f-]{36})/gi

async function resolveLocalMedia(row: JobRow, localId: string): Promise<string> {
  const db = getDatabase()
  const cached = db.prepare('SELECT remote_url FROM product_media_uploads WHERE site_id=? AND local_id=?')
    .get(row.site_id, localId) as { remote_url: string } | undefined
  if (cached) return cached.remote_url
  const localPath = join(app.getPath('userData'), 'media', `${localId}.webp`)
  const bytes = await readFile(localPath)
  if (bytes.length > 25 * 1024 * 1024) throw new Error('Queued WebP image exceeds the 25 MB upload limit.')
  if (!safeStorage.isEncryptionAvailable()) throw new Error('Secure credential storage is unavailable.')
  const auth = JSON.parse(safeStorage.decryptString(Buffer.from(row.credentials_encrypted, 'base64'))) as { username?: string; password?: string }
  if (!auth.username || !auth.password) throw new Error('WordPress username and Application Password are required to upload queued images.')
  const fileName = `${localId}.webp`
  const response = await fetch(`${row.url}/wp-json/wp/v2/media`, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${Buffer.from(`${auth.username}:${auth.password.replace(/\s+/g, ' ').trim()}`).toString('base64')}`,
      'Content-Disposition': `attachment; filename="${fileName}"`,
      'Content-Type': 'image/webp',
      Accept: 'application/json'
    },
    body: bytes,
    redirect: 'error',
    signal: AbortSignal.timeout(60000)
  })
  if (!response.ok) throw new Error(`Queued image upload failed (HTTP ${response.status}).`)
  const media = await response.json() as { id?: number; source_url?: string }
  if (!media.id || !media.source_url) throw new Error('WordPress returned an invalid queued image response.')
  db.prepare('INSERT OR REPLACE INTO product_media_uploads (site_id, local_id, remote_media_id, remote_url, uploaded_at) VALUES (?, ?, ?, ?, ?)')
    .run(row.site_id, localId, media.id, media.source_url, new Date().toISOString())
  return media.source_url
}

async function resolveHtmlMedia(row: JobRow, html: string): Promise<string> {
  let result = html
  const matches = [...html.matchAll(localMediaPattern)]
  for (const match of matches) {
    const marker = match[0]
    const localId = match[1]
    if (localId) result = result.split(marker).join(await resolveLocalMedia(row, localId))
  }
  return result
}

async function productPayload(row: JobRow, sku: string): Promise<Record<string, unknown>> {
  let categoryIds: number[] = []
  try { categoryIds = JSON.parse(row.category_ids_json) as number[] } catch { /* use no categories */ }
  const downloads = await resolveProductFiles(row)
  const description = await resolveHtmlMedia(row, row.description)
  const shortDescription = await resolveHtmlMedia(row, row.short_description)
  const imageUrl = row.image_url.startsWith('wp-local-media://')
    ? await resolveLocalMedia(row, row.image_url.slice('wp-local-media://'.length))
    : row.image_url
  const tagNames = [...new Set((row.product_tags || '').split(',').map(tag => tag.trim()).filter(Boolean))].slice(0, 30)
  const tags: Array<{ id: number }> = []
  for (const tagName of tagNames) {
    const search = await wooRequest(row, `products/tags?search=${encodeURIComponent(tagName)}&per_page=100`)
    if (!search.ok) throw new Error(`Could not search WooCommerce product tags (HTTP ${search.status}).`)
    const found = await search.json() as Array<{ id: number; name: string }>
    let tag = found.find(item => item.name.toLocaleLowerCase() === tagName.toLocaleLowerCase())
    if (!tag) {
      const created = await wooRequest(row, 'products/tags', { method: 'POST', body: JSON.stringify({ name: tagName }) })
      if (!created.ok) throw new Error(`Could not create product tag "${tagName}" (HTTP ${created.status}).`)
      tag = await created.json() as { id: number; name: string }
    }
    tags.push({ id: tag.id })
  }
  const seoMeta: Array<{ key: string; value: string }> = []
  if (row.seo_plugin === 'both' || row.seo_plugin === 'yoast') {
    if (row.seo_title) seoMeta.push({ key: '_yoast_wpseo_title', value: row.seo_title })
    if (row.seo_description) seoMeta.push({ key: '_yoast_wpseo_metadesc', value: row.seo_description })
    if (row.focus_keyword) seoMeta.push({ key: '_yoast_wpseo_focuskw', value: row.focus_keyword })
  }
  if (row.seo_plugin === 'both' || row.seo_plugin === 'rank_math') {
    if (row.seo_title) seoMeta.push({ key: 'rank_math_title', value: row.seo_title })
    if (row.seo_description) seoMeta.push({ key: 'rank_math_description', value: row.seo_description })
    if (row.focus_keyword) seoMeta.push({ key: 'rank_math_focus_keyword', value: row.focus_keyword })
  }
  getDatabase().prepare('UPDATE products SET description=?, short_description=?, image_url=?, updated_at=? WHERE id=?')
    .run(description, shortDescription, imageUrl, new Date().toISOString(), row.product_id)
  return {
    name: row.name,
    type: 'simple',
    status: 'publish',
    description,
    short_description: shortDescription,
    sku,
    regular_price: row.regular_price,
    sale_price: row.sale_price,
    virtual: Boolean(row.is_virtual),
    downloadable: Boolean(row.is_downloadable) || downloads.length > 0,
    downloads,
    categories: categoryIds.map(id => ({ id })),
    tags,
    images: imageUrl ? [{ src: imageUrl }] : [],
    ...(row.product_slug ? { slug: row.product_slug } : {}),
    meta_data: [ { key: '_wp_publisher_job_id', value: row.id }, ...seoMeta ]
  }
}

export async function processPublishingQueue(): Promise<void> {
  if (running) return
  if (!net.isOnline()) {
    const previous = internetReachable
    internetReachable = false
    if (previous) notifyApp({ type: 'warning', title: 'Internet connection lost', message: 'Publishing queue is paused until the connection returns.' })
    const now = new Date().toISOString()
    getDatabase().prepare("UPDATE publishing_jobs SET status='paused_offline', next_attempt_at=NULL, updated_at=? WHERE status IN ('queued','retry_wait')").run(now)
    return
  }
  running = true
  try {
    if (Date.now() - lastQueueStartNotice > 5 * 60 * 1000) {
      const pending = getDatabase().prepare("SELECT COUNT(*) AS count FROM publishing_jobs WHERE status IN ('queued','retry_wait','paused_offline')").get() as { count: number }
      if (pending.count > 0) { lastQueueStartNotice = Date.now(); notifyApp({ type: 'info', title: 'Publishing queue is running', message: pending.count + ' item(s) are waiting to be sent.' }, false) }
    }
    const db = getDatabase()
    // Recover jobs left in "publishing" after an app crash; reconciliation runs before any new POST.
    db.prepare("UPDATE publishing_jobs SET status = 'retry_wait', next_attempt_at = ?, last_error = 'Recovered after application restart.', updated_at = ? WHERE status = 'publishing'")
      .run(new Date().toISOString(), new Date().toISOString())
    const rows = db.prepare(`
      SELECT j.id, j.product_id, j.site_id, j.status, j.attempts, j.remote_product_id, j.next_attempt_at,
        p.name, p.description, p.short_description, p.sku, p.regular_price, p.sale_price,
        p.is_virtual, p.is_downloadable, p.category_ids_json, p.image_url, p.seo_title, p.seo_description, p.focus_keyword, p.product_slug, p.product_tags, p.seo_plugin, p.download_file_path, p.download_media_url, p.product_files_json,
        s.url, s.credentials_encrypted
      FROM publishing_jobs j JOIN products p ON p.id = j.product_id
      JOIN sites s ON s.id = j.site_id
      WHERE j.status IN ('queued', 'retry_wait', 'paused_offline')
        AND (j.next_attempt_at IS NULL OR j.next_attempt_at <= ?)
      ORDER BY j.created_at ASC LIMIT 3
    `).all(new Date().toISOString()) as JobRow[]
    for (const row of rows) {
      if (!net.isOnline()) break
      await publishOne(row)
    }
  } finally { running = false }
}

export async function checkStoreHealth(): Promise<void> {
  if (healthRunning) return
  healthRunning = true
  try {
    await probeInternet()
    const db = getDatabase()
    const sites = db.prepare('SELECT id, url, platform, credentials_encrypted FROM sites').all() as Array<{
      id: string; url: string; platform: string; credentials_encrypted: string
    }>
    const checkedAt = new Date().toISOString()
    const results = await Promise.all(sites.map(async site => {
      let siteOk = false
      let siteCode: number | null = null
      let siteMessage = ''
      let latency = 0
      let apiOk: number | null = null
      let apiCode: number | null = null
      let apiMessage = ''
      try {
        if (!net.isOnline()) throw new Error('Device is offline')
        const started = Date.now()
        let ping: Response
        try {
          ping = await fetch(site.url, { method: 'HEAD', redirect: 'follow', signal: AbortSignal.timeout(8000) })
        } catch {
          ping = await fetch(site.url, { method: 'GET', redirect: 'follow', signal: AbortSignal.timeout(8000) })
        }
        latency = Date.now() - started
        siteCode = ping.status
        siteOk = ping.status < 500
        if (!siteOk) siteMessage = `Website returned HTTP ${ping.status}`
      } catch (error) {
        siteMessage = error instanceof Error ? error.message : 'Website ping failed'
      }
      try {
        if (!net.isOnline()) throw new Error('Device is offline')
        if (!safeStorage.isEncryptionAvailable()) throw new Error('Secure credential storage is unavailable')
        const auth = JSON.parse(safeStorage.decryptString(Buffer.from(site.credentials_encrypted, 'base64'))) as {
          username?: string; password?: string; consumerKey?: string; consumerSecret?: string
        }
        const isWoo = site.platform === 'woocommerce'
        const token = isWoo
          ? Buffer.from(`${auth.consumerKey || ''}:${auth.consumerSecret || ''}`).toString('base64')
          : Buffer.from(`${auth.username || ''}:${(auth.password || '').replace(/\s+/g, ' ').trim()}`).toString('base64')
        const endpoint = isWoo ? 'wc/v3/products?per_page=1' : 'wp/v2/users/me'
        const response = await fetch(`${site.url}/wp-json/${endpoint}`, {
          headers: { Authorization: `Basic ${token}`, Accept: 'application/json' },
          redirect: 'follow', signal: AbortSignal.timeout(12000)
        })
        apiCode = response.status
        apiOk = response.ok ? 1 : 0
        if (!response.ok) apiMessage = `API returned HTTP ${response.status}`
      } catch (error) {
        apiOk = 0
        apiMessage = error instanceof Error ? error.message : 'API check failed'
      }
      return { site, siteOk, siteCode, siteMessage, latency, apiOk, apiCode, apiMessage }
    }))
    const insert = db.prepare(`INSERT INTO site_health_checks
      (id, site_id, checked_at, ok, latency_ms, http_status, message, api_ok, api_http_status, api_message)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
    const saveResults = db.transaction(() => {
      for (const result of results) {
        insert.run(randomUUID(), result.site.id, checkedAt, result.siteOk ? 1 : 0, result.latency,
          result.siteCode, result.siteMessage.slice(0, 500), result.apiOk, result.apiCode, result.apiMessage.slice(0, 500))
      }
    })
    saveResults()
  } finally { healthRunning = false }
}
export function startBackgroundServices(): void {
  if (!workerTimer) {
    void processPublishingQueue()
    workerTimer = setInterval(() => void processPublishingQueue(), 15000)
  }
  if (!healthTimer) {
    void checkStoreHealth()
    healthTimer = setInterval(() => void checkStoreHealth(), 300000)
  }
}

export function stopBackgroundServices(): void {
  if (workerTimer) clearInterval(workerTimer)
  if (healthTimer) clearInterval(healthTimer)
  workerTimer = undefined
  healthTimer = undefined
}

export function getHealthOverview(): unknown {
  const db = getDatabase()
  const sites = db.prepare(`
    SELECT s.id, s.name, s.url, s.platform,
      (SELECT ok FROM site_health_checks h WHERE h.site_id=s.id ORDER BY checked_at DESC LIMIT 1) AS online,
      (SELECT latency_ms FROM site_health_checks h WHERE h.site_id=s.id ORDER BY checked_at DESC LIMIT 1) AS latency_ms,
      (SELECT checked_at FROM site_health_checks h WHERE h.site_id=s.id ORDER BY checked_at DESC LIMIT 1) AS last_checked,
      (SELECT api_ok FROM site_health_checks h WHERE h.site_id=s.id ORDER BY checked_at DESC LIMIT 1) AS api_ok,
      (SELECT api_http_status FROM site_health_checks h WHERE h.site_id=s.id ORDER BY checked_at DESC LIMIT 1) AS api_http_status,
      (SELECT api_message FROM site_health_checks h WHERE h.site_id=s.id ORDER BY checked_at DESC LIMIT 1) AS api_message,
      (SELECT COUNT(*) FROM site_health_checks h WHERE h.site_id=s.id AND datetime(h.checked_at) >= datetime('now','-24 hours')) AS checks_24h,
      (SELECT COALESCE(AVG(ok)*100,0) FROM site_health_checks h WHERE h.site_id=s.id AND datetime(h.checked_at) >= datetime('now','-24 hours')) AS uptime_24h,
      (SELECT COUNT(*) FROM site_health_checks h WHERE h.site_id=s.id AND datetime(h.checked_at) >= datetime('now','-7 days')) AS checks_7d,
      (SELECT COALESCE(AVG(ok)*100,0) FROM site_health_checks h WHERE h.site_id=s.id AND datetime(h.checked_at) >= datetime('now','-7 days')) AS uptime_7d,
      (SELECT COUNT(*) FROM site_health_checks h WHERE h.site_id=s.id AND datetime(h.checked_at) >= datetime('now','-30 days')) AS checks_30d,
      (SELECT COALESCE(AVG(ok)*100,0) FROM site_health_checks h WHERE h.site_id=s.id AND datetime(h.checked_at) >= datetime('now','-30 days')) AS uptime_30d
    FROM sites s ORDER BY s.name
  `).all()
  const history = db.prepare(`
    SELECT site_id, strftime('%Y-%m-%d %H:00', checked_at) AS checked_at,
      CASE WHEN AVG(ok) >= 0.5 THEN 1 ELSE 0 END AS ok,
      CAST(AVG(latency_ms) AS INTEGER) AS latency_ms
    FROM site_health_checks
    WHERE datetime(checked_at) >= datetime('now','-24 hours')
    GROUP BY site_id, strftime('%Y-%m-%d %H:00', checked_at)
    ORDER BY checked_at DESC LIMIT 500
  `).all()
  const queue = db.prepare(`SELECT status, COUNT(*) AS count FROM publishing_jobs GROUP BY status`).all()
  return { internetOnline: internetReachable, sites, history, queue, sampledAt: new Date().toISOString() }
}
