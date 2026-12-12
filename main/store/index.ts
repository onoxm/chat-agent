import type { ConfigState } from '@types'
import { app } from 'electron'
import Store from 'electron-store'

/** 本地配置，落盘在 userData/config.json */
export const configStore = new Store<ConfigState>({ name: 'config' })

/** 初始化对话数据目录：只在为空时落到桌面，之后所有使用方都拿到非空值 */
export const ensureConversationsDataPath = () => {
  if (configStore.get('conversationsDataPath')) return

  configStore.set('conversationsDataPath', app.getPath('desktop'))
}
