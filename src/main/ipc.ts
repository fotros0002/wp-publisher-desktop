import { ipcMain } from 'electron'
import { z } from 'zod'
import { listSites, removeSite, saveSite, testSiteConnection } from './site-store'
import { deleteProduct, listProducts, listPublishingQueue, queueProduct, saveProduct } from './product-store'
import { selectAndStorePdf } from './media-store'

let registered = false

export function registerIpcHandlers(): void {
  if (registered) return
  registered = true
  ipcMain.handle('sites:list', () => listSites())
  ipcMain.handle('sites:create', (_event, input: unknown) => saveSite(input))
  ipcMain.handle('sites:delete', (_event, id: unknown) => removeSite(z.string().uuid().parse(id)))
  ipcMain.handle('sites:test-connection', (_event, input: unknown) => testSiteConnection(input))
  ipcMain.handle('products:list', () => listProducts())
  ipcMain.handle('products:create', (_event, input: unknown) => saveProduct(input))
  ipcMain.handle('products:delete', (_event, id: unknown) => deleteProduct(id))
  ipcMain.handle('products:queue', (_event, id: unknown) => queueProduct(id))
  ipcMain.handle('queue:list', () => listPublishingQueue())
  ipcMain.handle('media:select-pdf', () => selectAndStorePdf())
}
