import { cancelAllChats, hasRunningChat } from '@main/agnet'
import { BrowserWindow, dialog, type MessageBoxOptions } from 'electron'

let quitConfirmed = false

/** 是否需要阻止关闭：模型仍在运行且尚未确认退出 */
export const needsQuitConfirm = () => !quitConfirmed && hasRunningChat()

/** 模型仍在运行时弹窗确认，确认退出后中断所有推理 */
export const confirmQuitIfRunning = async (win?: BrowserWindow) => {
  if (!needsQuitConfirm()) return true

  const options: MessageBoxOptions = {
    type: 'warning',
    title: '模型正在运行',
    message: '模型正在生成回复，确定要退出吗？',
    detail: '退出会中断当前正在生成的内容。',
    buttons: ['取消', '停止并退出'],
    defaultId: 0,
    cancelId: 0,
    noLink: true
  }

  const { response } = win
    ? await dialog.showMessageBox(win, options)
    : await dialog.showMessageBox(options)

  if (response !== 1) return false

  quitConfirmed = true
  cancelAllChats()

  return true
}
