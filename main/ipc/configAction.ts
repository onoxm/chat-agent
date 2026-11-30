import { CHANNELS, type ModelInfo } from '@types'
import { app, BrowserWindow, dialog, type OpenDialogOptions } from 'electron'
import { readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { z } from 'zod/v4'
import { defineInvokeAction } from './define'

const modelListSchema = z.array(
  z.object({ label: z.string(), url: z.string(), apiKey: z.string() })
)

export const importConfig = defineInvokeAction(
  CHANNELS.IMPORT_CONFIG,
  'settings',
  async event => {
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

    if (canceled || filePaths.length === 0) return null

    const content = await readFile(filePaths[0], 'utf8')

    let parsed: unknown
    try {
      parsed = JSON.parse(content)
    } catch {
      throw new Error('配置文件不是合法的 JSON')
    }

    const result = modelListSchema.safeParse(parsed)

    if (!result.success) throw new Error('配置文件结构不正确，需为模型数组')

    return result.data satisfies ModelInfo[]
  }
)

export const exportConfig = defineInvokeAction(
  CHANNELS.EXPORT_CONFIG,
  'settings',
  async (event, dir, config) => {
    const win = BrowserWindow.fromWebContents(event.sender)

    const options = {
      title: "导出配置",
      defaultPath: path.join(dir || app.getPath("desktop"), "config.json"),
      filters: [{ name: "JSON", extensions: ["json"] }],
    };

    const { canceled, filePath } = win
      ? await dialog.showSaveDialog(win, options)
      : await dialog.showSaveDialog(options)

    if (canceled || !filePath) return ''

    await writeFile(filePath, JSON.stringify(config, null, 2), 'utf8')

    return filePath
  }
)
