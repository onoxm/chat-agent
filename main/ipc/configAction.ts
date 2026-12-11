import { CHANNELS, type ConfigPatch, type ModelInfo } from '@types'
import {
  app,
  BrowserWindow,
  dialog,
  type IpcMainInvokeEvent,
  type OpenDialogOptions
} from 'electron'
import { readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { z } from 'zod/v4'
import { configStore } from '../store'
import { defineInvokeAction, defineSendAction } from './define'

const modelSchema = z.object({
  label: z.string(),
  url: z.string(),
  apiKey: z.string()
})

const providersSchema = z.array(modelSchema)

// 通用设置导入的结构校验，字段均可缺省；模型相关配置由「模型」页单独导入
const appConfigSchema = z.object({
  theme: z.enum(['light', 'dark', 'system']).optional(),
  language: z.string().optional(),
  asideShow: z.boolean().optional(),
  asideWidth: z.number().optional(),
  asideWidthScope: z.tuple([z.number(), z.number()]).optional(),
  alwaysOnTop: z.boolean().optional()
})

/** 弹出文件选择框读取 JSON；用对象区分「取消」与合法的 JSON null */
const readJsonFromDialog = async (
  event: IpcMainInvokeEvent
): Promise<{ canceled: true } | { canceled: false; data: unknown }> => {
  const win = BrowserWindow.fromWebContents(event.sender)

  const options: OpenDialogOptions = {
    title: '导入配置',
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
const writeJsonByDialog = async (
  event: IpcMainInvokeEvent,
  dir: string,
  fileName: string,
  config: unknown
): Promise<string> => {
  const win = BrowserWindow.fromWebContents(event.sender)

  const options = {
    title: '导出配置',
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

export const importConfig = defineInvokeAction(
  CHANNELS.IMPORT_CONFIG,
  'settings',
  async event => {
    const file = await readJsonFromDialog(event)

    if (file.canceled) return null

    const result = providersSchema.safeParse(file.data)

    if (!result.success) throw new Error('配置文件结构不正确，需为模型数组')

    return result.data satisfies ModelInfo[]
  }
)

export const exportConfig = defineInvokeAction(
  CHANNELS.EXPORT_CONFIG,
  'settings',
  (event, dir, config) => writeJsonByDialog(event, dir, 'config.json', config)
)

export const importAppConfig = defineInvokeAction(
  CHANNELS.IMPORT_APP_CONFIG,
  'settings',
  async event => {
    const file = await readJsonFromDialog(event)

    if (file.canceled) return null

    const result = appConfigSchema.safeParse(file.data)

    if (!result.success) throw new Error('配置文件结构不正确')

    return result.data satisfies ConfigPatch
  }
)

export const exportAppConfig = defineInvokeAction(
  CHANNELS.EXPORT_APP_CONFIG,
  'settings',
  (event, dir, config) => writeJsonByDialog(event, dir, 'settings.json', config)
)

export const getConfig = defineSendAction(
  CHANNELS.GET_CONFIG,
  'global',
  event => {
    // 渲染进程通过 sendSync 读取，启动时同步恢复状态
    event.returnValue = configStore.store
  }
)
export const setConfig = defineSendAction(
  CHANNELS.SET_CONFIG,
  'global',
  (_, patch) => {
    configStore.set(patch)
  }
)
