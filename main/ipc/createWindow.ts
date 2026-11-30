import { createSettingsWindow } from '@main/window'
import { CHANNELS } from '@types'
import { defineSendAction } from './define'

export const createWindow = defineSendAction(
  CHANNELS.CREATE_WINDOW,
  'global',
  (_, windowName) => {
    switch (windowName) {
      case 'settings':
        createSettingsWindow()
        break
    }
  }
)
