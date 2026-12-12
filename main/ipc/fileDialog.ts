import {
  app,
  BrowserWindow,
  dialog,
  type IpcMainInvokeEvent,
  type OpenDialogOptions
} from 'electron'
import { readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'

/** 弹出文件选择框读取 JSON；用对象区分「取消」与合法的 JSON null */
export const readJsonFromDialog = async (
  event: IpcMainInvokeEvent,
  title = '导入配置'
): Promise<{ canceled: true } | { canceled: false; data: unknown }> => {
  const win = BrowserWindow.fromWebContents(event.sender)

  const options: OpenDialogOptions = {
    title,
    defaultPath: app.getPath('desktop'),
    properties: ['openFile'],
    filters: [{ name: 'JSON', extensions: ['json'] }]
  }

  const { canceled, filePaths } = win
    ? await dialog.showOpenDialog(win, options)
    : await dialog.showOpenDialog(options)

  if (canceled || filePaths.length === 0) return { canceled: true }

  const content = await readFile(filePaths[0], 'utf8')

  try {
    return { canceled: false, data: JSON.parse(content) }
  } catch {
    throw new Error('配置文件不是合法的 JSON')
  }
}

/** 弹出保存框写入 JSON，返回实际写入路径，取消时返回空串 */
export const writeJsonByDialog = async (
  event: IpcMainInvokeEvent,
  dir: string,
  fileName: string,
  config: unknown,
  title = '导出配置'
): Promise<string> => {
  const win = BrowserWindow.fromWebContents(event.sender)

  const options = {
    title,
    defaultPath: path.join(dir || app.getPath('desktop'), fileName),
    filters: [{ name: 'JSON', extensions: ['json'] }]
  }

  const { canceled, filePath } = win
    ? await dialog.showSaveDialog(win, options)
    : await dialog.showSaveDialog(options)

  if (canceled || !filePath) return ''

  await writeFile(filePath, JSON.stringify(config, null, 2), 'utf8')

  return filePath
}
