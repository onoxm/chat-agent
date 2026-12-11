import { CHANNELS, WindowAction } from '@types'
import {
  app,
  BrowserWindow,
  dialog,
  shell,
  type OpenDialogOptions
} from 'electron'
import { mkdir } from 'node:fs/promises'
import { defineInvokeAction, defineSendAction } from './define'

export const openDir = defineInvokeAction(
  CHANNELS.OPEN_DIR,
  'settings',
  async (_, dirPath) => {
    // 渲染进程传入的路径优先，避免路径还在防抖落盘时读到旧值
    const dir = dirPath || app.getPath('desktop')

    // 自定义目录可能尚未创建，打开前先保证存在
    await mkdir(dir, { recursive: true })

    return shell.openPath(dir)
  }
)

export const selectDir = defineInvokeAction(
  CHANNELS.SELECT_DIR,
  'settings',
  async (event, dirPath) => {
    const win = BrowserWindow.fromWebContents(event.sender)

    const options: OpenDialogOptions = {
      title: '选择目录',
      defaultPath: dirPath || app.getPath('desktop'),
      properties: ['openDirectory', 'createDirectory']
    }

    const { canceled, filePaths } = win
      ? await dialog.showOpenDialog(win, options)
      : await dialog.showOpenDialog(options)

    if (canceled || filePaths.length === 0) return ''

    return filePaths[0]
  }
)

export const windowBasicAction = defineSendAction(
  CHANNELS.WINDOW_ACTION,
  'global',
  (event, action, state) => {
    const window = BrowserWindow.fromWebContents(event.sender)

    switch (action) {
      case WindowAction.Close:
        window?.close()
        break
      case WindowAction.Maximize:
        if (window?.isMaximized()) window.unmaximize()
        else window?.maximize()
        break
      case WindowAction.Minimize:
        window?.minimize()
        break
      case WindowAction.AlwaysOnTop:
        if (state !== undefined) window?.setAlwaysOnTop(state)
        break
    }
  }
)
