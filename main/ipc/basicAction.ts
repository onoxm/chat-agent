import { CHANNELS, WindowAction } from '@types'
import { BrowserWindow, dialog, shell, type OpenDialogOptions } from 'electron'
import { mkdir } from 'node:fs/promises'
import { defineInvokeAction, defineSendAction } from './define'

export const openDir = defineInvokeAction(
  CHANNELS.OPEN_DIR,
  'settings',
  async (_, dirPath) => {
    // 路径在应用初始化时已补全，自定义目录可能尚未创建，打开前先保证存在
    await mkdir(dirPath, { recursive: true })

    return shell.openPath(dirPath)
  }
)

export const selectDir = defineInvokeAction(
  CHANNELS.SELECT_DIR,
  'settings',
  async (event, dirPath) => {
    const win = BrowserWindow.fromWebContents(event.sender)

    const options: OpenDialogOptions = {
      title: '选择目录',
      defaultPath: dirPath,
      properties: ['openDirectory', 'createDirectory']
    }

    const { canceled, filePaths } = win
      ? await dialog.showOpenDialog(win, options)
      : await dialog.showOpenDialog(options)

    if (canceled || filePaths.length === 0) return ''

    return filePaths[0]
  }
)

/** 每个窗口动作的处理，新增动作时只在这里补一条，不用改控制流 */
const windowActionHandlers: Record<
  WindowAction,
  (window: BrowserWindow, state?: boolean) => void
> = {
  [WindowAction.Close]: window => window.close(),
  [WindowAction.Maximize]: window =>
    window.isMaximized() ? window.unmaximize() : window.maximize(),
  [WindowAction.Minimize]: window => window.minimize(),
  [WindowAction.AlwaysOnTop]: (window, state) => {
    if (state !== undefined) window.setAlwaysOnTop(state)
  }
}

export const windowBasicAction = defineSendAction(
  CHANNELS.WINDOW_ACTION,
  'global',
  (event, action, state) => {
    const window = BrowserWindow.fromWebContents(event.sender)

    if (window) windowActionHandlers[action](window, state)
  }
)
