import { ipcMain } from 'electron'
import { z } from 'zod'
import { listSites, removeSite, saveSite, searchWooProductCategories, syncWooProductCategories, testSiteConnection } from './site-store'
import { deleteProduct, listProducts, listPublishingQueue, queueProduct, saveProduct } from './product-store'
import { selectAndStorePdf } from './media-store'

let registered = false

export function registerIpcHandlers(): void {
  if (registered) return
  registered = true
  ipcMain.handle('sites:list', () => listSites())
  ipcMain.handle('sites:create', async (_event, input: unknown) => {\n    const site = saveSite(input)\n    if (site.platform === 'woocommerce') {\n      try { await syncWooProductCategories(site.id) } catch { /* Category search can retry online when the product form opens. */ }\n    }\n    return site\n  })
  ipcMain.handle('sites:delete', (_event, id: unknown) => removeSite(z.string().uuid().parse(id)))
  ipcMain.handle('sites:test-connection', (_event, input: unknown) => testSiteConnection(input))\n  ipcMain.handle('sites:sync-product-categories', (_event, siteId: unknown) => syncWooProductCategories(siteId))\n  ipcMain.handle('products:search-categories', (_event, siteId: unknown, query: unknown) => searchWooProductCategories(siteId, query))
  ipcMain.handle('products:list', () => listProducts())
  ipcMain.handle('products:create', (_event, input: unknown) => saveProduct(input))
  ipcMain.handle('products:delete', (_event, id: unknown) => deleteProduct(id))
  ipcMain.handle('products:queue', (_event, id: unknown) => queueProduct(id))
  ipcMain.handle('queue:list', () => listPublishingQueue())
  ipcMain.handle('media:select-pdf', () => selectAndStorePdf())
}
