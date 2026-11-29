import { windowManager } from '@main/window'

export const createSettingsWindow = () => {
  const settingsWin = windowManager.create({
    windowName: 'settings',
    width: 920,
    height: 700,
    minWidth: 800,
    minHeight: 600
  })
  if (settingsWin.isVisible()) {
    settingsWin.show()
  }
}
