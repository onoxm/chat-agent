import type { ConfigState } from '@types'
import Store from 'electron-store'

/** 本地配置，落盘在 userData/config.json */
export const configStore = new Store<ConfigState>({ name: 'config' })
