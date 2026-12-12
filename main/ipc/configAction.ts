import { CHANNELS, type ConfigPatch } from '@types'
import { configStore } from '../store'
import { defineSendAction } from './define'

export const getConfig = defineSendAction(
  CHANNELS.GET_CONFIG,
  'global',
  event => {
    // 渲染进程通过 sendSync 读取，启动时同步恢复状态
    event.returnValue = { ...configStore.store } satisfies ConfigPatch
  }
)

export const setConfig = defineSendAction(
  CHANNELS.SET_CONFIG,
  'global',
  (_, patch) => {
    configStore.set(patch)
  }
)
