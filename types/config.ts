import type { InitialStateType } from '@/store'

/** 内置对话模式的标识 */
export type PromptModeKey = 'general' | 'code' | 'writing' | 'translate'

/** 需要持久化到本地配置文件的字段 */
export const CONFIG_KEYS = [
  'theme',
  'language',
  'asideShow',
  'asideWidth',
  'asideWidthScope',
  'alwaysOnTop',
  'promptModes',
  'defaultProvider',
  'providers',
  'conversationsDataPath'
] as const

export type ConfigState = Pick<InitialStateType, (typeof CONFIG_KEYS)[number]>

export type ConfigPatch = Partial<ConfigState>

/** 明文设置；conversationsDataPath 是机器相关路径，不写入备份 */
export type BackupSettings = Omit<ConfigPatch, 'conversationsDataPath'>

/** 备份包中加密的内容，apiKey 为明文（整块由备份密码加密） */
export interface BackupPayload {
  providers: ConfigState['providers']
  defaultProvider: ConfigState['defaultProvider']
}

export const BACKUP_KIND = 'chat-agent-backup'
/** 模型配置为「供应商 + 多个模型」的两级结构 */
export const BACKUP_VERSION = 2

export interface BackupEnvelope {
  kind: typeof BACKUP_KIND
  version: typeof BACKUP_VERSION
  createdAt: string
  settings: BackupSettings
  secrets: {
    kdf: {
      name: 'scrypt'
      N: number
      r: number
      p: number
      salt: string
    }
    cipher: {
      alg: 'aes-256-gcm'
      iv: string
      tag: string
      data: string
    }
  }
}

/** 导入备份后返回给渲染进程的应用结果，apiKey 已重新用本机 safeStorage 加密 */
export interface BackupRestoreResult {
  settings: BackupSettings
  providers: ConfigState['providers']
  defaultProvider: ConfigState['defaultProvider']
}
