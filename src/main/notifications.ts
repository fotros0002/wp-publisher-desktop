import { BrowserWindow, Notification } from 'electron'

export type AppEvent = {
  id: string
  type: 'success' | 'warning' | 'error' | 'info'
  title: string
  message: string
  createdAt: string
}

export function notifyApp(event: Omit<AppEvent, 'id' | 'createdAt'>, desktop = true): void {
  const payload: AppEvent = { ...event, id: `${Date.now()}-${Math.random().toString(36).slice(2)}`, createdAt: new Date().toISOString() }
  for (const window of BrowserWindow.getAllWindows()) {
    if (!window.isDestroyed()) window.webContents.send('app:event', payload)
  }
  if (desktop && Notification.isSupported()) {
    const notification = new Notification({ title: event.title, body: event.message, silent: true })
    notification.show()
  }
}
