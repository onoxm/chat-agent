import { defineGlobalState, defineMiddleware } from '@onoxm/react-tools'
import {
  CONFIG_KEYS,
  type ConfigPatch,
  type ProviderInfo,
  type ProviderModelRef,
  type PromptModeKey
} from '@types'
import type { ThemeMode } from 'ono-react-element'

const initialState = {
  theme: 'light' as ThemeMode,
  language: 'zh',
  asideShow: true,
  asideWidth: 240,
  asideWidthScope: [200, 320],
  alwaysOnTop: false,
  promptModes: {} as Partial<Record<PromptModeKey, string>>,
  maximized: false,
  defaultProvider: {} as ProviderModelRef,
  providers: [] as ProviderInfo[],
  conversationsDataPath: '',
  /** 正在流式输出的会话 id，仅供界面展示，不持久化 */
  streamingConversationId: ''
}

export type InitialStateType = typeof initialState

const pickConfig = (state: InitialStateType): ConfigPatch => {
  const patch: Record<string, unknown> = {}

  for (const key of CONFIG_KEYS) {
    if (state[key] !== undefined) patch[key] = state[key]
  }

  return patch as ConfigPatch
}

// 模型名等输入会高频触发 setState，合并后再统一落盘
let pendingPatch: ConfigPatch | null = null
let flushTimer: ReturnType<typeof setTimeout> | undefined

const flushConfig = () => {
  clearTimeout(flushTimer)
  flushTimer = undefined

  if (!pendingPatch) return

  window.api.setConfig(pendingPatch)
  pendingPatch = null
}

window.addEventListener('beforeunload', flushConfig)

const configMiddleware = defineMiddleware<InitialStateType>(
  api => next => action => {
    const result = next(action)

    pendingPatch = pickConfig(api.getState())

    clearTimeout(flushTimer)
    flushTimer = setTimeout(flushConfig, 300)

    return result
  },
  {
    rehydrate: () => window.api.getConfig() as InitialStateType
  }
)

export const useStore = defineGlobalState(initialState, [configMiddleware])
