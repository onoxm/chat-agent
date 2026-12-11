import type { InitialStateType } from '@/store'

/** 需要持久化到本地配置文件的字段 */
export const CONFIG_KEYS = [
  'theme',
  'language',
  'asideShow',
  'asideWidth',
  'asideWidthScope',
  'alwaysOnTop',
  'defaultModel',
  'providers',
  'encryptionPassphrase',
  'conversationsDataPath'
] as const

export type ConfigState = Pick<InitialStateType, (typeof CONFIG_KEYS)[number]>

export type ConfigPatch = Partial<ConfigState>
