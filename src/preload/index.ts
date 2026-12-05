import { contextBridge } from 'electron'

contextBridge.exposeInMainWorld('appInfo', {
  platform: process.platform,
  version: '0.1.0'
})
