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

contextBridge.exposeInMainWorld('appInfo', { platform: process.platform, version: '0.1.0' })
contextBridge.exposeInMainWorld('siteApi', {
  list: (): Promise<SiteSummary[]> => ipcRenderer.invoke('sites:list'),
  create: (input: SiteInput): Promise<SiteSummary> => ipcRenderer.invoke('sites:create', input),
  delete: (id: string): Promise<{ success: true }> => ipcRenderer.invoke('sites:delete', id),
  testConnection: (input: SiteInput): Promise<{ ok: true; message: string; siteName: string }> =>
    ipcRenderer.invoke('sites:test-connection', input)
})
