import { app, dialog } from 'electron'
import { copyFile, mkdir, stat } from 'node:fs/promises'
import { extname, join } from 'node:path'
import { randomUUID } from 'node:crypto'

export type StoredMedia = { fileName: string; localPath: string; size: number }

export async function selectAndStorePdf(): Promise<StoredMedia | null> {
  const result = await dialog.showOpenDialog({
    title: 'Select a PDF file',
    properties: ['openFile'],
    filters: [{ name: 'PDF documents', extensions: ['pdf'] }]
  })
  if (result.canceled || result.filePaths.length === 0) return null
  const source = result.filePaths[0]
  if (extname(source).toLowerCase() !== '.pdf') throw new Error('Only PDF files are supported.')
  const info = await stat(source)
  if (info.size > 100 * 1024 * 1024) throw new Error('The PDF file must be smaller than 100 MB.')
  const directory = join(app.getPath('userData'), 'media')
  await mkdir(directory, { recursive: true })
  const fileName = `${randomUUID()}.pdf`
  const localPath = join(directory, fileName)
  await copyFile(source, localPath)
  return { fileName: source.split(/[\\/]/).pop() || fileName, localPath, size: info.size }
}
