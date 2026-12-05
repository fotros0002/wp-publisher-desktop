export {}

declare global {
  interface Window {
    appInfo: { platform: string; version: string }
    siteApi: {
      list: () => Promise<Array<{
        id: string; name: string; url: string
        platform: 'wordpress' | 'woocommerce'; createdAt: string; updatedAt: string
      }>>
      create: (input: {
        name: string; url: string; platform: 'wordpress' | 'woocommerce'
        credentials: { username?: string; password?: string; consumerKey?: string; consumerSecret?: string }
      }) => Promise<{
        id: string; name: string; url: string
        platform: 'wordpress' | 'woocommerce'; createdAt: string; updatedAt: string
      }>
      delete: (id: string) => Promise<{ success: true }>
      testConnection: (input: {
        name: string; url: string; platform: 'wordpress' | 'woocommerce'
        credentials: { username?: string; password?: string; consumerKey?: string; consumerSecret?: string }
      }) => Promise<{ ok: true; message: string; siteName: string }>
    }
  }
}
