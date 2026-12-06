import { contextBridge, ipcRenderer } from 'electron'
import type { AppEvent } from '../main/notifications'

type SiteSummary = {
  id: string; name: string; url: string
  platform: 'wordpress' | 'woocommerce'
  createdAt: string; updatedAt: string
}
type SiteInput = {
  name: string; url: string; platform: 'wordpress' | 'woocommerce'
  credentials: { username?: string; password?: string; consumerKey?: string; consumerSecret?: string }
}
type ProductInput = {
  id?: string; siteId: string; name: string; description: string; shortDescription: string
  sku: string; regularPrice: string; salePrice: string
  isVirtual: boolean; isDownloadable: boolean; downloadFilePath: string; productFiles: Array<{ id: string; fileName: string; localPath: string; size: number; mimeType: string }>; categoryIds: number[]; imageUrl: string; productTags: string; seoPlugin: 'both' | 'yoast' | 'rank_math' | 'none'; seoTitle: string; seoDescription: string; focusKeyword: string; productSlug: string
}

contextBridge.exposeInMainWorld('appInfo', { platform: process.platform, version: '0.1.0' })
contextBridge.exposeInMainWorld('backupApi', {
  export: (input: { siteIds: string[]; includeProfiles: boolean; password: string }) => ipcRenderer.invoke('backup:export', input),
  import: (input: { password: string; conflict: 'skip' | 'replace' }) => ipcRenderer.invoke('backup:import', input)
})
contextBridge.exposeInMainWorld('appEvents', {
  onEvent: (callback: (event: AppEvent) => void) => {
    const listener = (_event: Electron.IpcRendererEvent, payload: AppEvent): void => callback(payload)
    ipcRenderer.on('app:event', listener)
    return () => ipcRenderer.removeListener('app:event', listener)
  }
})
contextBridge.exposeInMainWorld('siteApi', {
  list: (): Promise<SiteSummary[]> => ipcRenderer.invoke('sites:list'),
  listCredentialProfiles: () => ipcRenderer.invoke('credentials:list'),
  saveCredentialProfile: (input: { name: string; username: string; password: string }) => ipcRenderer.invoke('credentials:save', input),
  getCredentialProfile: (id: string) => ipcRenderer.invoke('credentials:get', id),
  deleteCredentialProfile: (id: string) => ipcRenderer.invoke('credentials:delete', id),
  create: (input: SiteInput): Promise<SiteSummary> => ipcRenderer.invoke('sites:create', input),
  delete: (id: string): Promise<{ success: true }> => ipcRenderer.invoke('sites:delete', id),
  getCredentials: (id: string) => ipcRenderer.invoke('sites:get-credentials', id),
  update: (input: SiteInput & { id: string }) => ipcRenderer.invoke('sites:update', input),
  testConnection: (input: SiteInput): Promise<{ ok: true; message: string; siteName: string }> =>
    ipcRenderer.invoke('sites:test-connection', input),
  syncProductCategories: (siteId: string): Promise<{ count: number }> =>
    ipcRenderer.invoke('sites:sync-product-categories', siteId)
})
contextBridge.exposeInMainWorld('productApi', {
  list: () => ipcRenderer.invoke('products:list'),
  create: (input: ProductInput) => ipcRenderer.invoke('products:create', input),
  listCategories: (siteId: string): Promise<Array<{ id: number; name: string; parent: number; count: number }>> => ipcRenderer.invoke('products:list-categories', siteId),
  searchCategories: (siteId: string, query: string): Promise<Array<{ id: number; name: string; parent: number; count: number }>> =>
    ipcRenderer.invoke('products:search-categories', siteId, query),
  createCategory: (siteId: string, name: string, parent: number): Promise<{ id: number; name: string; parent: number; count: number }> =>
    ipcRenderer.invoke('products:create-category', siteId, name, parent),
  delete: (id: string) => ipcRenderer.invoke('products:delete', id),
  queue: (id: string) => ipcRenderer.invoke('products:queue', id)
})
contextBridge.exposeInMainWorld('queueApi', { list: () => ipcRenderer.invoke('queue:list'), retry: (id: string) => ipcRenderer.invoke('queue:retry', id) })
contextBridge.exposeInMainWorld('healthApi', {
  overview: () => ipcRenderer.invoke('health:overview'),
  checkNow: () => ipcRenderer.invoke('health:check-now')
})
contextBridge.exposeInMainWorld('mediaApi', {
  selectProductFiles: () => ipcRenderer.invoke('media:select-product-files'),
  selectImage: () => ipcRenderer.invoke('media:select-image'),
  uploadImage: (siteId: string, fileName: string, base64: string) => ipcRenderer.invoke('media:upload-image', siteId, fileName, base64),
  storeWebp: (fileName: string, base64: string) => ipcRenderer.invoke('media:store-webp', fileName, base64)
})
