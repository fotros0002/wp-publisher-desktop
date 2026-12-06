import { ipcMain } from 'electron'
import { z } from 'zod'
import { listSites, removeSite, saveSite, updateSite, getSiteCredentials, searchWooProductCategories, syncWooProductCategories, createWooProductCategory, listCachedWooProductCategories, testSiteConnection, listCredentialProfiles, saveCredentialProfile, getCredentialProfile, removeCredentialProfile } from './site-store'
import { deleteProduct, listProducts, listPublishingQueue, queueProduct, saveProduct } from './product-store'
import { selectAndStoreProductFiles, selectImage, uploadWordPressImage, storeWebpImage } from './media-store'
import { checkStoreHealth, getHealthOverview, processPublishingQueue } from './publishing-engine'
import { exportAccountBackup, importAccountBackup } from './backup-store'

let registered = false

export function registerIpcHandlers(): void {
  if (registered) return
  registered = true
  ipcMain.handle('sites:list', () => listSites())
  ipcMain.handle('backup:export', (_event, input: unknown) => exportAccountBackup(input))
  ipcMain.handle('backup:import', (_event, input: unknown) => importAccountBackup(input))
  ipcMain.handle('credentials:list', () => listCredentialProfiles())
  ipcMain.handle('credentials:save', (_event, input: unknown) => saveCredentialProfile(input))
  ipcMain.handle('credentials:get', (_event, id: unknown) => getCredentialProfile(id))
  ipcMain.handle('credentials:delete', (_event, id: unknown) => removeCredentialProfile(id))
  ipcMain.handle('sites:create', async (_event, input: unknown) => {
    await testSiteConnection(input)
    const site = saveSite(input)
    if (site.platform === 'woocommerce') {
      void syncWooProductCategories(site.id).catch(() => undefined) // Category cache can refresh in the background.
    }
    return site
  })
  ipcMain.handle('sites:delete', (_event, id: unknown) => removeSite(z.string().uuid().parse(id)))
  ipcMain.handle('sites:get-credentials', (_event, id: unknown) => getSiteCredentials(id))
  ipcMain.handle('sites:update', async (_event, input: unknown) => {
    const value = z.object({ id: z.string().uuid() }).passthrough().parse(input)
    const { id: _id, ...siteInput } = value
    await testSiteConnection(siteInput)
    const site = updateSite(input)
    if (site.platform === 'woocommerce') {
      void syncWooProductCategories(site.id).catch(() => undefined) // Do not block the site editor on category sync.
    }
    void processPublishingQueue()
    return site
  })
  ipcMain.handle('sites:test-connection', (_event, input: unknown) => testSiteConnection(input))
  ipcMain.handle('sites:sync-product-categories', (_event, siteId: unknown) => syncWooProductCategories(siteId))
  ipcMain.handle('products:search-categories', (_event, siteId: unknown, query: unknown) => searchWooProductCategories(siteId, query))
  ipcMain.handle('products:list-categories', (_event, siteId: unknown) => listCachedWooProductCategories(siteId))
  ipcMain.handle('products:create-category', (_event, siteId: unknown, name: unknown, parent: unknown) => createWooProductCategory(siteId, name, parent))
  ipcMain.handle('products:list', () => listProducts())
  ipcMain.handle('products:create', (_event, input: unknown) => { const product = saveProduct(input); void processPublishingQueue(); return product })
  ipcMain.handle('products:delete', (_event, id: unknown) => deleteProduct(id))
  ipcMain.handle('products:queue', async (_event, id: unknown) => { const result = queueProduct(id); void processPublishingQueue(); return result })
  ipcMain.handle('queue:list', () => listPublishingQueue())
  ipcMain.handle('health:overview', () => getHealthOverview())
  ipcMain.handle('health:check-now', async () => { await checkStoreHealth(); return getHealthOverview() })
  ipcMain.handle('queue:retry', async (_event, id: unknown) => {
    const jobId = z.string().uuid().parse(id)
    const { getDatabase } = await import('./database')
    const db = getDatabase()
    const result = db.prepare("UPDATE publishing_jobs SET status='queued', next_attempt_at=NULL, last_error='', updated_at=? WHERE id=? AND status IN ('retry_wait','needs_attention','paused_offline')").run(new Date().toISOString(), jobId)
    if (!result.changes) throw new Error('This publishing job cannot be retried in its current state.')
    void processPublishingQueue()
    return { success: true as const }
  })
  ipcMain.handle('media:select-product-files', () => selectAndStoreProductFiles())
  ipcMain.handle('media:select-image', () => selectImage())
  ipcMain.handle('media:upload-image', (_event, siteId: unknown, fileName: unknown, base64: unknown) => uploadWordPressImage(siteId, fileName, base64))
  ipcMain.handle('media:store-webp', (_event, fileName: unknown, base64: unknown) => storeWebpImage(fileName, base64))
}
