import { contextBridge, ipcRenderer } from 'electron'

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
  siteId: string; name: string; description: string; shortDescription: string
  sku: string; regularPrice: string; salePrice: string
  isVirtual: boolean; isDownloadable: boolean; downloadFilePath: string
}

contextBridge.exposeInMainWorld('appInfo', { platform: process.platform, version: '0.1.0' })
contextBridge.exposeInMainWorld('siteApi', {
  list: (): Promise<SiteSummary[]> => ipcRenderer.invoke('sites:list'),
  create: (input: SiteInput): Promise<SiteSummary> => ipcRenderer.invoke('sites:create', input),
  delete: (id: string): Promise<{ success: true }> => ipcRenderer.invoke('sites:delete', id),
  testConnection: (input: SiteInput): Promise<{ ok: true; message: string; siteName: string }> =>
    ipcRenderer.invoke('sites:test-connection', input)
})
contextBridge.exposeInMainWorld('productApi', {
  list: () => ipcRenderer.invoke('products:list'),
  create: (input: ProductInput) => ipcRenderer.invoke('products:create', input),
  delete: (id: string) => ipcRenderer.invoke('products:delete', id),
  queue: (id: string) => ipcRenderer.invoke('products:queue', id)
})
contextBridge.exposeInMainWorld('queueApi', { list: () => ipcRenderer.invoke('queue:list') })
contextBridge.exposeInMainWorld('mediaApi', { selectPdf: () => ipcRenderer.invoke('media:select-pdf') })
