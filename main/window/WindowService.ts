import { ipcAction } from '@main/ipc'
import { CHANNELS, WindowName } from '@types'
import {
  BrowserWindow,
  BrowserWindowConstructorOptions,
  nativeTheme
} from 'electron'
import path from 'node:path'
import { confirmQuitIfRunning, needsQuitConfirm } from './quitGuard'
import { configStore } from '@main/store'

type WindowServiceOptions = BrowserWindowConstructorOptions & {
  windowName?: WindowName
}

const basicWindowOptions: WindowServiceOptions = {
  title: 'Chat Agent',
  width: 1200,
  height: 800,
  show: false,
  minWidth: 1200,
  minHeight: 800,
  titleBarStyle: 'hidden',
  webPreferences: {
    preload: path.join(__dirname, 'preload.cjs')
  }
}

/** 各窗口的差异化启动配置，新增窗口时只在这里补一条，不用改 create 的控制流 */
const windowPresets: Record<
  WindowName,
  () => Partial<BrowserWindowConstructorOptions>
> = {
  main: () => ({ alwaysOnTop: configStore.get('alwaysOnTop') }),
  settings: () => ({
    width: 920,
    height: 700,
    minWidth: 800,
    minHeight: 600
  })
}

/** 先铺与主题一致的底色，避免深色主题下窗口首帧闪白 */
const windowBackgroundColor = () => {
  const theme = configStore.get('theme')
  const dark =
    theme === 'dark' || (theme === 'system' && nativeTheme.shouldUseDarkColors)

  return dark ? '#1c232d' : '#ffffff'
}

export class WindowService {
  private static instance: WindowService
  #windows: Map<WindowName, BrowserWindow>
  private constructor() {
    this.#windows = new Map()
  }

  public create(options?: WindowServiceOptions) {
    const { windowName = 'main', ...rest } = options || {}

    if (this.hasWindow(windowName)) return this.getWindow(windowName)!

    const windowOptions = {
      ...basicWindowOptions,
      backgroundColor: windowBackgroundColor(),
      ...windowPresets[windowName](),
      ...rest
    }

    const win = new BrowserWindow(windowOptions)

    this.#loadWindow(win, windowName)

    if (process.env.NODE_ENV === 'development') {
      win.webContents.openDevTools()
    }

    this.#windows.set(windowName, win)

    ipcAction[windowName].on.forEach(({ channel, handle }) =>
      win.webContents.ipc.on(channel, handle)
    )

    ipcAction[windowName].handle.forEach(({ channel, handle }) =>
      win.webContents.ipc.handle(channel, handle)
    )

    // 窗口最大化状态变化时同步给渲染进程，用于维护 URL 上的 maximized 参数
    const sendMaximized = (maximized: boolean) =>
      win.webContents.send(CHANNELS.ON_WINDOW_STATE, {
        type: 'maximized',
        data: maximized
      })

    win.on('maximize', () => sendMaximized(true))
    win.on('unmaximize', () => sendMaximized(false))

    win.once('ready-to-show', () => {
      win.show()
    })

    // 模型仍在运行时阻止主窗口关闭，确认退出后再真正关闭
    win.on('close', async event => {
      if (windowName !== 'main' || !needsQuitConfirm()) return

      event.preventDefault()

      if (await confirmQuitIfRunning(win)) win.close()
    })

    win.once('closed', () => {
      this.#windows.delete(windowName)
    })

    return win
  }

  #loadWindow(window: BrowserWindow, windowName: WindowName = 'main') {
    if (MAIN_WINDOW_VITE_DEV_SERVER_URL) {
      window.loadURL(`${MAIN_WINDOW_VITE_DEV_SERVER_URL}?window=${windowName}`)
    } else {
      window.loadFile(
        path.join(__dirname, `../renderer/${MAIN_WINDOW_VITE_NAME}/index.html`),
        { query: { window: windowName } }
      )
    }
  }

  public static getInstance(): WindowService {
    if (!WindowService.instance) {
      WindowService.instance = new WindowService()
    }
    return WindowService.instance
  }

  public hasWindow(windowName: WindowName = 'main') {
    return this.#windows.has(windowName)
  }

  public getWindow(windowName: WindowName = 'main') {
    return this.#windows.get(windowName)
  }

  public getAllWindows() {
    return Array.from(this.#windows.values())
  }

  public getWindowByWebContents(webContent: Electron.WebContents) {
    return this.getAllWindows().find(win => win.webContents === webContent)
  }
}

export const windowManager = WindowService.getInstance()
