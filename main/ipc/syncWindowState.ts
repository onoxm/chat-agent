import { windowManager } from '@main/window'
import { CHANNELS } from '@types'
import { BrowserWindow } from 'electron'
import { defineInvokeAction, defineSendAction } from './define'

export const syncWindowState = defineSendAction(
  CHANNELS.SEND_WINDOW_STATE,
  'global',
  (_, targetWindow, type, data) => {
    if (targetWindow === 'all')
      return windowManager.getAllWindows().forEach(window => {
        window.webContents.send(CHANNELS.ON_WINDOW_STATE, { type, data })
      })

    if (!windowManager.hasWindow(targetWindow)) return
    windowManager
      .getWindow(targetWindow)!
      .webContents.send(CHANNELS.ON_WINDOW_STATE, { type, data })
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
