import { ipcMain } from 'electron'
import { z } from 'zod'
import { listSites, removeSite, saveSite, testSiteConnection } from './site-store'

let registered = false

export function registerIpcHandlers(): void {
  if (registered) return
  registered = true
  ipcMain.handle('sites:list', () => listSites())
  ipcMain.handle('sites:create', (_event, input: unknown) => saveSite(input))
  ipcMain.handle('sites:delete', (_event, id: unknown) => removeSite(z.string().uuid().parse(id)))
  ipcMain.handle('sites:test-connection', (_event, input: unknown) => testSiteConnection(input))
}
