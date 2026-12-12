import { app, BrowserWindow, ipcMain } from 'electron'
import started from 'electron-squirrel-startup'
import { ipcAction } from './ipc'
import { ensureConversationsDataPath } from './store'
import { createTray } from './tray'
import { windowManager } from './window'
import { confirmQuitIfRunning, needsQuitConfirm } from './window/quitGuard'

// Handle creating/removing shortcuts on Windows when installing/uninstalling.
if (started) {
  app.quit()
}

// This method will be called when Electron has finished
// initialization and is ready to create browser windows.
// Some APIs can only be used after this event occurs.
app.whenReady().then(() => {
  // 先补全对话数据目录，窗口加载后读到的配置不会是空字符串
  ensureConversationsDataPath()

  windowManager.create()

  // const appMenu = Menu.getApplicationMenu()?.items ?? [];

  // const menuTemplate: MenuItemConstructorOptions[] = [
  //   {
  //     role: "help",
  //     submenu: [
  //       {
  //         label: "Documentation",
  //         click: () => {
  //           shell.openExternal("https://space.bilibili.com/824806");
  //         },
  //       },
  //     ],
  //   },
  // ];

  // const menu = Menu.buildFromTemplate([...appMenu, ...menuTemplate]);
  // Menu.setApplicationMenu(menu);

  ipcAction.global.on.forEach(({ channel, handle }) =>
    ipcMain.on(channel, handle)
  )

  ipcAction.global.handle.forEach(({ channel, handle }) =>
    ipcMain.handle(channel, handle)
  )

  createTray()

  // On OS X it's common to re-create a window in the app when the
  // dock icon is clicked and there are no other windows open.
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      windowManager.create()
    }
  })
})

// 应用退出（如托盘退出）时，模型仍在运行则先确认
app.on('before-quit', event => {
  if (!needsQuitConfirm()) return

  event.preventDefault()

  confirmQuitIfRunning(windowManager.getWindow('main')).then(confirmed => {
    if (confirmed) app.quit()
  })
})

// Quit when all windows are closed, except on macOS. There, it's common
// for applications and their menu bar to stay active until the user quits
// explicitly with Cmd + Q.
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})

// In this file you can include the rest of your app's specific main process
// code. You can also put them in separate files and import them here.
