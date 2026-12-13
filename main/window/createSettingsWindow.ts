import { windowManager } from '@main/window'

export const createSettingsWindow = () => {
  const settingsWin = windowManager.create({ windowName: 'settings' })

  if (settingsWin.isVisible()) {
    settingsWin.show()
  }
}
