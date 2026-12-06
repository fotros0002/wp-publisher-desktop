import { dialog, safeStorage } from 'electron'
import { randomBytes, scryptSync, createCipheriv, createDecipheriv, randomUUID } from 'node:crypto'
import { readFile, writeFile, stat } from 'node:fs/promises'
import { getDatabase } from './database'
import { z } from 'zod'

const FORMAT = 'wp-publisher-backup'
const VERSION = 1
const siteIdsSchema = z.array(z.string().uuid()).max(500)
const backupSchema = z.object({
  format: z.literal(FORMAT), version: z.literal(VERSION), createdAt: z.string(),
  sites: z.array(z.object({
    name: z.string().min(1).max(100), url: z.string().url().max(500),
    platform: z.enum(['wordpress', 'woocommerce']),
    credentials: z.object({ username: z.string(), password: z.string(), consumerKey: z.string().optional(), consumerSecret: z.string().optional() })
  }).strict()).max(500),
  credentialProfiles: z.array(z.object({
    name: z.string().min(1).max(80), username: z.string(), password: z.string()
  }).strict()).max(500)
}).strict()

function normalizeImportedUrl(value: string): string {
  const parsed = new URL(value)
  if (!['http:', 'https:'].includes(parsed.protocol)) throw new Error('Backup contains an unsupported website protocol.')
  if (parsed.protocol !== 'https:' && !['localhost', '127.0.0.1', '[::1]'].includes(parsed.hostname)) {
    throw new Error('Backup contains an insecure HTTP website address.')
  }
  if (parsed.username || parsed.password) throw new Error('Backup website addresses must not contain embedded credentials.')
  return parsed.toString().replace(/\/$/, '')
}

function deriveKey(password: string, salt: Buffer): Buffer {
  return scryptSync(password, salt, 32, { N: 1 << 15, r: 8, p: 1, maxmem: 64 * 1024 * 1024 })
}
function encryptBackup(payload: unknown, password: string): string {
  if (password.length < 10 || password.length > 200) throw new Error('Backup password must contain at least 10 characters.')
  const salt = randomBytes(16), iv = randomBytes(12)
  const cipher = createCipheriv('aes-256-gcm', deriveKey(password, salt), iv)
  const ciphertext = Buffer.concat([cipher.update(JSON.stringify(payload), 'utf8'), cipher.final()])
  return JSON.stringify({ format: FORMAT, version: VERSION, kdf: 'scrypt', cipher: 'aes-256-gcm',
    salt: salt.toString('base64'), iv: iv.toString('base64'), tag: cipher.getAuthTag().toString('base64'),
    data: ciphertext.toString('base64') }, null, 2)
}
function decryptBackup(raw: string, password: string): unknown {
  const envelope = z.object({
    format: z.literal(FORMAT), version: z.literal(VERSION), kdf: z.literal('scrypt'),
    cipher: z.literal('aes-256-gcm'), salt: z.string(), iv: z.string(), tag: z.string(), data: z.string()
  }).strict().parse(JSON.parse(raw))
  const salt = Buffer.from(envelope.salt, 'base64'), iv = Buffer.from(envelope.iv, 'base64')
  if (salt.length !== 16 || iv.length !== 12) throw new Error('Invalid backup encryption metadata.')
  try {
    const decipher = createDecipheriv('aes-256-gcm', deriveKey(password, salt), iv)
    decipher.setAuthTag(Buffer.from(envelope.tag, 'base64'))
    const plain = Buffer.concat([decipher.update(Buffer.from(envelope.data, 'base64')), decipher.final()]).toString('utf8')
    return backupSchema.parse(JSON.parse(plain))
  } catch { throw new Error('Backup password is incorrect or the file is damaged.') }
}

export async function exportAccountBackup(input: unknown): Promise<{ canceled: boolean; path?: string; sites: number; profiles: number }> {
  const options = z.object({ siteIds: siteIdsSchema, includeProfiles: z.boolean(), password: z.string().min(10).max(200) }).strict().parse(input)
  if (!safeStorage.isEncryptionAvailable()) throw new Error('Secure credential storage is unavailable on this device.')
  const db = getDatabase()
  const siteRows = options.siteIds.length
    ? db.prepare(`SELECT name,url,platform,credentials_encrypted FROM sites WHERE id IN (${options.siteIds.map(() => '?').join(',')}) ORDER BY name`).all(...options.siteIds) as Array<Record<string, unknown>>
    : []
  const sites = siteRows.map(row => ({
    name: String(row.name), url: String(row.url), platform: row.platform as 'wordpress' | 'woocommerce',
    credentials: JSON.parse(safeStorage.decryptString(Buffer.from(String(row.credentials_encrypted), 'base64'))) as {
      username: string; password: string; consumerKey?: string; consumerSecret?: string
    }
  }))
  const profileRows = options.includeProfiles
    ? db.prepare('SELECT name,credentials_encrypted FROM credential_profiles ORDER BY name').all() as Array<Record<string, unknown>>
    : []
  const credentialProfiles = profileRows.map(row => {
    const credentials = JSON.parse(safeStorage.decryptString(Buffer.from(String(row.credentials_encrypted), 'base64'))) as { username: string; password: string }
    return { name: String(row.name), username: credentials.username, password: credentials.password }
  })
  const payload = backupSchema.parse({ format: FORMAT, version: VERSION, createdAt: new Date().toISOString(), sites, credentialProfiles })
  const result = await dialog.showSaveDialog({ title: 'Export WP Publisher backup', defaultPath: `wp-publisher-backup-${new Date().toISOString().slice(0,10)}.wppbackup`,
    filters: [{ name: 'WP Publisher encrypted backup', extensions: ['wppbackup'] }] })
  if (result.canceled || !result.filePath) return { canceled: true, sites: sites.length, profiles: credentialProfiles.length }
  await writeFile(result.filePath, encryptBackup(payload, options.password), { encoding: 'utf8' })
  return { canceled: false, path: result.filePath, sites: sites.length, profiles: credentialProfiles.length }
}

export async function importAccountBackup(input: unknown): Promise<{ canceled: boolean; importedSites: number; skippedSites: number; importedProfiles: number; skippedProfiles: number }> {
  const options = z.object({ password: z.string().min(1).max(200), conflict: z.enum(['skip','replace']) }).strict().parse(input)
  if (!safeStorage.isEncryptionAvailable()) throw new Error('Secure credential storage is unavailable on this device.')
  const result = await dialog.showOpenDialog({ title: 'Import WP Publisher backup', properties: ['openFile'],
    filters: [{ name: 'WP Publisher encrypted backup', extensions: ['wppbackup'] }] })
  if (result.canceled || result.filePaths.length === 0) return { canceled: true, importedSites: 0, skippedSites: 0, importedProfiles: 0, skippedProfiles: 0 }
  const fileInfo = await stat(result.filePaths[0]!)
  if (fileInfo.size > 10 * 1024 * 1024) throw new Error('Backup file is larger than the 10 MB limit.')
  const raw = await readFile(result.filePaths[0]!, 'utf8')
  const backup = backupSchema.parse(decryptBackup(raw, options.password))
  const db = getDatabase(), now = new Date().toISOString()
  let importedSites = 0, skippedSites = 0, importedProfiles = 0, skippedProfiles = 0
  const transaction = db.transaction(() => {
    for (const site of backup.sites) {
      const url = normalizeImportedUrl(site.url)
      const existing = db.prepare('SELECT id FROM sites WHERE lower(url)=lower(?)').get(url)
      if (existing && options.conflict === 'skip') { skippedSites++; continue }
      const encrypted = safeStorage.encryptString(JSON.stringify({
        username: site.credentials.username, password: site.credentials.password,
        consumerKey: site.credentials.consumerKey || '', consumerSecret: site.credentials.consumerSecret || ''
      })).toString('base64')
      if (existing) {
        db.prepare('UPDATE sites SET name=?,platform=?,credentials_encrypted=?,updated_at=? WHERE id=?')
          .run(site.name, site.platform, encrypted, now, String((existing as {id:string}).id))
      } else {
        db.prepare('INSERT INTO sites (id,name,url,platform,credentials_encrypted,created_at,updated_at) VALUES (?,?,?,?,?,?,?)')
          .run(randomUUID(), site.name, url, site.platform, encrypted, now, now)
      }
      importedSites++
    }
    for (const profile of backup.credentialProfiles) {
      const existing = db.prepare('SELECT id FROM credential_profiles WHERE lower(name)=lower(?)').get(profile.name)
      if (existing && options.conflict === 'skip') { skippedProfiles++; continue }
      const encrypted = safeStorage.encryptString(JSON.stringify({ username: profile.username, password: profile.password, consumerKey: '', consumerSecret: '' })).toString('base64')
      if (existing) db.prepare('UPDATE credential_profiles SET credentials_encrypted=?,updated_at=? WHERE id=?')
        .run(encrypted, now, String((existing as {id:string}).id))
      else db.prepare('INSERT INTO credential_profiles (id,name,credentials_encrypted,created_at,updated_at) VALUES (?,?,?,?,?)')
        .run(randomUUID(), profile.name, encrypted, now, now)
      importedProfiles++
    }
  })
  transaction()
  return { canceled: false, importedSites, skippedSites, importedProfiles, skippedProfiles }
}
