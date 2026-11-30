import { CHANNELS, WindowAction } from '@types'
import { BrowserWindow } from 'electron'
import { defineSendAction } from './define'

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
