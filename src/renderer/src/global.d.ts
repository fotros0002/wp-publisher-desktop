export {}

declare global {
  interface Window {
    appInfo: { platform: string; version: string }
    backupApi: {
      export: (input: { siteIds: string[]; includeProfiles: boolean; password: string }) => Promise<{ canceled: boolean; path?: string; sites: number; profiles: number }>
      import: (input: { password: string; conflict: 'skip' | 'replace' }) => Promise<{ canceled: boolean; importedSites: number; skippedSites: number; importedProfiles: number; skippedProfiles: number }>
    }
    appEvents: { onEvent: (callback: (event: { id: string; type: 'success' | 'warning' | 'error' | 'info'; title: string; message: string; createdAt: string }) => void) => () => void }
    siteApi: {
      listCredentialProfiles: () => Promise<Array<{ id: string; name: string; createdAt: string; updatedAt: string }>>
      saveCredentialProfile: (input: { name: string; username: string; password: string }) => Promise<{ id: string; name: string; createdAt: string; updatedAt: string }>
      getCredentialProfile: (id: string) => Promise<{ username: string; password: string }>
      deleteCredentialProfile: (id: string) => Promise<{ success: true }>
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
      getCredentials: (id: string) => Promise<{ username: string; password: string; consumerKey?: string; consumerSecret?: string }>
      update: (input: { id: string; name: string; url: string; platform: 'wordpress' | 'woocommerce'; credentials: { username: string; password: string; consumerKey?: string; consumerSecret?: string } }) => Promise<{ id: string; name: string; url: string; platform: 'wordpress' | 'woocommerce'; createdAt: string; updatedAt: string }>
      delete: (id: string) => Promise<{ success: true }>
      testConnection: (input: {
        name: string; url: string; platform: 'wordpress' | 'woocommerce'
        credentials: { username?: string; password?: string; consumerKey?: string; consumerSecret?: string }
      }) => Promise<{ ok: true; message: string; siteName: string }>
      syncProductCategories: (siteId: string) => Promise<{ count: number }>
    }
    productApi: {
      list: () => Promise<Array<{ id: string; siteId: string; siteName: string; name: string; sku: string; regularPrice: string; salePrice: string; isVirtual: boolean; isDownloadable: boolean; downloadFilePath: string; productFiles: Array<{ id: string; fileName: string; localPath: string; size: number; mimeType: string; remoteUrl?: string }>; imageUrl: string; description: string; shortDescription: string; categoryIds: number[]; seoTitle: string; seoDescription: string; focusKeyword: string; productSlug: string; productTags: string; seoPlugin: 'both' | 'yoast' | 'rank_math' | 'none'; status: string; createdAt: string; updatedAt: string }>>
      create: (input: { id?: string; siteId: string; name: string; description: string; shortDescription: string; sku: string; regularPrice: string; salePrice: string; isVirtual: boolean; isDownloadable: boolean; downloadFilePath: string; productFiles: Array<{ id: string; fileName: string; localPath: string; size: number; mimeType: string; remoteUrl?: string }>; categoryIds: number[]; imageUrl: string; productTags: string; seoPlugin: 'both' | 'yoast' | 'rank_math' | 'none'; seoTitle: string; seoDescription: string; focusKeyword: string; productSlug: string }) => Promise<unknown>
      listCategories: (siteId: string) => Promise<Array<{ id: number; name: string; parent: number; count: number }>>
      searchCategories: (siteId: string, query: string) => Promise<Array<{ id: number; name: string; parent: number; count: number }>>
      createCategory: (siteId: string, name: string, parent: number) => Promise<{ id: number; name: string; parent: number; count: number }>
      delete: (id: string) => Promise<{ success: true }>
      queue: (id: string) => Promise<{ success: true }>
    }
    queueApi: { list: () => Promise<Array<{ id: string; status: string; attempts: number; last_error: string; created_at: string; product_name: string; site_id: string; site_name: string; site_url: string; platform: string }>>; retry: (id: string) => Promise<{ success: true }> }
    healthApi: {
      overview: () => Promise<{ internetOnline: boolean; sampledAt: string; sites: Array<{ id: string; name: string; url: string; platform: string; online: number | null; latency_ms: number | null; last_checked: string | null; api_ok: number | null; api_http_status: number | null; api_message: string; checks_24h: number; uptime_24h: number; checks_7d: number; uptime_7d: number; checks_30d: number; uptime_30d: number }>; history: Array<{ site_id: string; checked_at: string; ok: number; latency_ms: number }>; queue: Array<{ status: string; count: number }> }>
      checkNow: () => Promise<{ internetOnline: boolean; sampledAt: string; sites: Array<{ id: string; name: string; url: string; platform: string; online: number | null; latency_ms: number | null; last_checked: string | null; api_ok: number | null; api_http_status: number | null; api_message: string; checks_24h: number; uptime_24h: number; checks_7d: number; uptime_7d: number; checks_30d: number; uptime_30d: number }>; history: Array<{ site_id: string; checked_at: string; ok: number; latency_ms: number }>; queue: Array<{ status: string; count: number }> }>
    }
    mediaApi: {
      selectProductFiles: () => Promise<Array<{ fileName: string; localPath: string; size: number; mimeType: string }>>
      selectImage: () => Promise<{ fileName: string; mimeType: string; base64: string; size: number } | null>
      uploadImage: (siteId: string, fileName: string, base64: string) => Promise<{ id: number; url: string }>
      storeWebp: (fileName: string, base64: string) => Promise<{ id: string; localRef: string }>
    }
  }
}
