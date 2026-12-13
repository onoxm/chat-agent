import { windowManager } from '@main/window'
import { CHANNELS, type CommunicationPayload } from '@types'
import { BrowserWindow } from 'electron'
import { defineInvokeAction, defineSendAction } from './define'

export const syncWindowState = defineSendAction(
  CHANNELS.SEND_WINDOW_STATE,
  'global',
  (_, targetWindow, type, data) => {
    // 参数来自通道契约的泛型拆分，这里重新组装成判别联合，TypeScript 无法自动证明配对关系
    const payload = { type, data } as CommunicationPayload

    if (targetWindow === 'all')
      return windowManager.getAllWindows().forEach(window => {
        window.webContents.send(CHANNELS.ON_WINDOW_STATE, payload)
      })

    if (!windowManager.hasWindow(targetWindow)) return
    windowManager
      .getWindow(targetWindow)!
      .webContents.send(CHANNELS.ON_WINDOW_STATE, payload)
  }
)

export const getCurrentWindowState = defineInvokeAction(
  CHANNELS.GET_CURRENT_WINDOW_STATE,
  'global',
  (event, state) => {
    const win = BrowserWindow.fromWebContents(event.sender)

    switch (state) {
      case 'maximized':
        return win?.isMaximized()
    }
  }
)
