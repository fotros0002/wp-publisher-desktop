import { app, dialog, safeStorage } from 'electron'
import { readFile, writeFile } from 'node:fs/promises'
import { getDatabase } from './database'
import { z } from 'zod'
import { copyFile, mkdir, stat } from 'node:fs/promises'
import { extname, join } from 'node:path'
import { randomUUID } from 'node:crypto'

export type StoredMedia = { fileName: string; localPath: string; size: number }

export async function selectAndStoreProductFiles(): Promise<Array<StoredMedia & { mimeType: string }>> {
  const result = await dialog.showOpenDialog({
    title: 'Select product attachments',
    properties: ['openFile', 'multiSelections'],
    filters: [
      { name: 'Product files', extensions: ['pdf','doc','docx','ppt','pptx','xls','xlsx','jpg','jpeg','png','webp','gif','bmp','svg','avif','txt','zip'] },
      { name: 'All files', extensions: ['*'] }
    ]
  })
  if (result.canceled || result.filePaths.length === 0) return []
  const directory = join(app.getPath('userData'), 'media')
  await mkdir(directory, { recursive: true })
  const allowed = new Set(['.pdf','.doc','.docx','.ppt','.pptx','.xls','.xlsx','.jpg','.jpeg','.png','.webp','.gif','.bmp','.svg','.avif','.txt','.zip'])
  const mime: Record<string,string> = {
    '.pdf':'application/pdf','.doc':'application/msword',
    '.docx':'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    '.ppt':'application/vnd.ms-powerpoint',
    '.pptx':'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    '.xls':'application/vnd.ms-excel',
    '.xlsx':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    '.jpg':'image/jpeg','.jpeg':'image/jpeg','.png':'image/png','.webp':'image/webp',
    '.gif':'image/gif','.bmp':'image/bmp','.svg':'image/svg+xml','.avif':'image/avif',
    '.txt':'text/plain','.zip':'application/zip'
  }
  const files: Array<StoredMedia & { mimeType: string }> = []
  for (const source of result.filePaths) {
    const ext = extname(source).toLowerCase()
    if (!allowed.has(ext)) throw new Error(`Unsupported product file type: ${ext || 'unknown'}`)
    const info = await stat(source)
    if (info.size > 100 * 1024 * 1024) throw new Error('Each product attachment must be smaller than 100 MB.')
    const storedName = `${randomUUID()}${ext}`
    const localPath = join(directory, storedName)
    await copyFile(source, localPath)
    files.push({ fileName: source.split(/[\\\\/]/).pop() || storedName, localPath, size: info.size, mimeType: mime[ext] || 'application/octet-stream' })
  }
  return files
}


export type SelectedImage = { fileName: string; mimeType: string; base64: string; size: number }

export async function selectImage(): Promise<SelectedImage | null> {
  const result = await dialog.showOpenDialog({
    title: 'Select product image',
    properties: ['openFile'],
    filters: [{ name: 'Images', extensions: ['jpg', 'jpeg', 'png', 'webp', 'gif', 'bmp', 'tif', 'tiff', 'avif', 'svg'] }]
  })
  if (result.canceled || result.filePaths.length === 0) return null
  const source = result.filePaths[0]
  const info = await stat(source)
  if (info.size > 25 * 1024 * 1024) throw new Error('The original image must be smaller than 25 MB.')
  const ext = extname(source).toLowerCase()
  const mimeTypes: Record<string, string> = {
    '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp',
    '.gif': 'image/gif', '.bmp': 'image/bmp', '.tif': 'image/tiff', '.tiff': 'image/tiff',
    '.avif': 'image/avif', '.svg': 'image/svg+xml'
  }
  const bytes = await readFile(source)
  return { fileName: source.split(/[\\\\/]/).pop() || 'image', mimeType: mimeTypes[ext] || 'application/octet-stream', base64: bytes.toString('base64'), size: info.size }
}

export async function uploadWordPressImage(siteIdInput: unknown, fileNameInput: unknown, base64Input: unknown): Promise<{ id: number; url: string }> {
  const siteId = z.string().uuid().parse(siteIdInput)
  const fileName = z.string().trim().min(1).max(200).parse(fileNameInput)
  const base64 = z.string().min(1).max(40_000_000).parse(base64Input)
  const row = getDatabase().prepare('SELECT url, credentials_encrypted FROM sites WHERE id = ?').get(siteId) as { url: string; credentials_encrypted: string } | undefined
  if (!row) throw new Error('Choose a connected website first.')
  if (!safeStorage.isEncryptionAvailable()) throw new Error('Secure credential storage is unavailable on this device.')
  const credentials = JSON.parse(safeStorage.decryptString(Buffer.from(row.credentials_encrypted, 'base64'))) as { username?: string; password?: string }
  if (!credentials.username || !credentials.password) throw new Error('WordPress username and Application Password are required for media uploads.')
  const bytes = Buffer.from(base64, 'base64')
  if (bytes.length > 25 * 1024 * 1024) throw new Error('The optimized image must be smaller than 25 MB.')
  const response = await fetch(`${row.url}/wp-json/wp/v2/media`, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${Buffer.from(`${credentials.username}:${credentials.password.replace(/\s+/g, ' ').trim()}`).toString('base64')}`,
      'Content-Disposition': `attachment; filename="${fileName.replace(/[^a-zA-Z0-9._-]/g, '-')}"`,
      'Content-Type': 'image/webp',
      Accept: 'application/json'
    },
    body: bytes,
    redirect: 'error',
    signal: AbortSignal.timeout(15000)
  })
  if (!response.ok) {
    if (response.status === 401 || response.status === 403) throw new Error('WordPress rejected media upload. Check the Application Password and the user’s media upload permission.')
    throw new Error(`WordPress media upload failed (HTTP ${response.status}).`)
  }
  const data: unknown = await response.json()
  if (typeof data !== 'object' || data === null || !('id' in data) || !('source_url' in data)) throw new Error('WordPress returned an invalid media response.')
  const media = data as { id: number; source_url: string }
  return { id: Number(media.id), url: String(media.source_url) }
}

export async function storeWebpImage(fileNameInput: unknown, base64Input: unknown): Promise<{ id: string; localRef: string }> {
  z.string().trim().min(1).max(200).parse(fileNameInput)
  const base64 = z.string().min(1).max(40_000_000).parse(base64Input)
  const bytes = Buffer.from(base64, 'base64')
  if (bytes.length > 25 * 1024 * 1024) throw new Error('The optimized image must be smaller than 25 MB.')
  if (bytes.length < 12 || bytes.toString('ascii', 0, 4) !== 'RIFF' || bytes.toString('ascii', 8, 12) !== 'WEBP') {
    throw new Error('The offline image must be a valid WebP file.')
  }
  const id = randomUUID()
  const directory = join(app.getPath('userData'), 'media')
  await mkdir(directory, { recursive: true })
  await writeFile(join(directory, `${id}.webp`), bytes, { flag: 'wx' })
  return { id, localRef: `wp-local-media://${id}` }
}
