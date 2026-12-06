import { app, BrowserWindow } from 'electron'
import { join } from 'node:path'
import { closeDatabase, getDatabase } from './database'
import { registerIpcHandlers } from './ipc'
import { startBackgroundServices, stopBackgroundServices } from './publishing-engine'

const createWindow = (): void => {
  const window = new BrowserWindow({
    width: 1440, height: 900, minWidth: 1024, minHeight: 700, show: false,
    icon: app.isPackaged ? join(process.resourcesPath, 'icons', 'icon.png') : join(__dirname, '../../build/icons/icon.png'),
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true, nodeIntegration: false, sandbox: true
    }
  })
  window.once('ready-to-show', () => window.show())
  if (process.env.ELECTRON_RENDERER_URL) void window.loadURL(process.env.ELECTRON_RENDERER_URL)
  else void window.loadFile(join(__dirname, '../renderer/index.html'))
}

app.whenReady().then(() => {
  if (process.platform === 'win32') app.setAppUserModelId('com.fotros0002.wp-publisher-desktop')
  getDatabase()
  registerIpcHandlers()
  startBackgroundServices()
  createWindow()
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('before-quit', () => { stopBackgroundServices(); closeDatabase() })
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})
