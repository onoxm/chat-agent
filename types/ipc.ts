import type { IpcMainEvent, IpcMainInvokeEvent } from 'electron'
import type { InitialStateType } from '@/store'
import type { AgentOptions, ChatRequestOptions } from './agent'
import { CHANNELS } from './channel'
import type { CommunicationPayload, CommunicationType } from './communication'
import type { ConfigPatch } from './config'
import type {
  AppendMessageParams,
  ConversationRecord,
  CreateConversationParams,
  MessageRecord,
  StorageStats
} from './db'
import type { ModelInfo } from './model'
import type { WindowAction } from './window-action'
import type { WindowName } from './window-name'

/** 渲染进程 invoke（有返回值）的通道契约，键直接引用 CHANNELS */
export type IpcInvokeMap = {
  [CHANNELS.GET_CURRENT_WINDOW_STATE]: {
    args: [state: 'maximized']
    result: boolean | undefined
  }
  [CHANNELS.ENCRYPT_STR]: {
    args: [password: string, str: string]
    result: string
  }
  [CHANNELS.DECRYPT_STR]: {
    args: [password: string, str: string]
    result: string
  }
  [CHANNELS.IMPORT_CONFIG]: {
    args: []
    result: ModelInfo[] | null
  }
  [CHANNELS.EXPORT_CONFIG]: {
    args: [dir: string, config: unknown]
    result: string
  }
  [CHANNELS.IMPORT_APP_CONFIG]: {
    args: []
    result: ConfigPatch | null
  }
  [CHANNELS.EXPORT_APP_CONFIG]: {
    args: [dir: string, config: ConfigPatch]
    result: string
  }
  [CHANNELS.OPEN_DIR]: {
    args: [path: string]
    /** 空串表示打开成功，否则为系统返回的错误信息 */
    result: string
  }
  [CHANNELS.SELECT_DIR]: {
    args: [path: string]
    /** 空串表示用户取消 */
    result: string
  }
  [CHANNELS.LIST_CONVERSATIONS]: {
    args: []
    result: ConversationRecord[]
  }
  [CHANNELS.CREATE_CONVERSATION]: {
    args: [params?: CreateConversationParams]
    result: ConversationRecord
  }
  [CHANNELS.LIST_CONVERSATION_MESSAGES]: {
    args: [conversationId: string]
    result: MessageRecord[]
  }
  [CHANNELS.APPEND_MESSAGE]: {
    args: [params: AppendMessageParams]
    result: MessageRecord
  }
  [CHANNELS.UPDATE_MESSAGE]: {
    args: [id: number, content: string]
    result: void
  }
  [CHANNELS.GET_CONVERSATION]: {
    args: [id: string]
    result: ConversationRecord | undefined
  }
  [CHANNELS.SET_CONVERSATION_MODEL]: {
    args: [id: string, model: string]
    result: void
  }
  [CHANNELS.GET_STORAGE_STATS]: {
    args: []
    result: StorageStats
  }
}

/** 渲染进程 send（无返回值）的通道契约，键直接引用 CHANNELS */
export type IpcSendMap = {
  [CHANNELS.WINDOW_ACTION]: {
    args: [action: WindowAction, state?: boolean]
  }
  [CHANNELS.CREATE_WINDOW]: {
    args: [windowName: WindowName]
  }
  [CHANNELS.SEND_WINDOW_STATE]: {
    args: [
      target: WindowName | 'all',
      type: CommunicationType,
      data: InitialStateType[CommunicationType]
    ]
  }
  [CHANNELS.CHAT_WITH_AGENT]: {
    args: [options: ChatRequestOptions]
  }
  [CHANNELS.CHAT_ABORT]: {
    args: [requestId: string]
  }
  [CHANNELS.GET_CONFIG]: {
    args: []
  }
  [CHANNELS.SET_CONFIG]: {
    args: [patch: ConfigPatch]
  }
}

/** 主进程 → 渲染进程的推送通道 */
export type IpcEventChannel =
  | typeof CHANNELS.ON_WINDOW_STATE
  | typeof CHANNELS.CHAT_WITH_AGENT_STREAM

export type IpcInvokeChannel = keyof IpcInvokeMap
export type IpcSendChannel = keyof IpcSendMap

/** 通道归属的窗口分组 */
export type IpcScope = 'global' | 'main' | 'settings'

export type IpcInvokeActionOf<C extends IpcInvokeChannel> = {
  mode: 'invoke'
  scope: IpcScope
  channel: C
  handle: (
    event: IpcMainInvokeEvent,
    ...args: IpcInvokeMap[C]['args']
  ) => IpcInvokeMap[C]['result'] | Promise<IpcInvokeMap[C]['result']>
}

export type IpcSendActionOf<C extends IpcSendChannel> = {
  mode: 'send'
  scope: IpcScope
  channel: C
  handle: (event: IpcMainEvent, ...args: IpcSendMap[C]['args']) => void
}

export type AnyIpcInvokeAction = {
  [C in IpcInvokeChannel]: IpcInvokeActionOf<C>
}[IpcInvokeChannel]

export type AnyIpcSendAction = {
  [C in IpcSendChannel]: IpcSendActionOf<C>
}[IpcSendChannel]

export type AnyIpcAction = AnyIpcInvokeAction | AnyIpcSendAction

/** 已完成分组的注册表：on 对应 ipcMain.on，handle 对应 ipcMain.handle */
export interface IpcMainActions {
  on: AnyIpcSendAction[]
  handle: AnyIpcInvokeAction[]
}

export type IpcActions = Record<IpcScope, IpcMainActions>

/** preload 通过 contextBridge 暴露给渲染进程的 API */
export interface ElectronAPI {
  windowAction: (action: WindowAction, state?: boolean) => void
  createWindow: (windowName: WindowName) => void
  sendState: <T extends CommunicationType>(
    target: WindowName | 'all',
    type: T,
    data: InitialStateType[T]
  ) => void
  getCurrentWindowState: (state: 'maximized') => Promise<boolean | undefined>

  encryptStr: (password: string, str: string) => Promise<string>
  decryptStr: (password: string, str: string) => Promise<string>

  importConfig: () => Promise<ModelInfo[] | null>
  exportConfig: (dir: string, config: unknown) => Promise<string>

  importAppConfig: () => Promise<ConfigPatch | null>
  exportAppConfig: (dir: string, config: ConfigPatch) => Promise<string>

  /** 打开目录（传空串时打开桌面），返回空串表示成功 */
  openDir: (path: string) => Promise<string>
  /** 选择目录（传空串时默认定位到桌面），返回空串表示取消 */
  selectDir: (path: string) => Promise<string>

  listConversations: () => Promise<ConversationRecord[]>
  createConversation: (
    params?: CreateConversationParams
  ) => Promise<ConversationRecord>
  listConversationMessages: (conversationId: string) => Promise<MessageRecord[]>
  appendMessage: (params: AppendMessageParams) => Promise<MessageRecord>
  updateMessage: (id: number, content: string) => Promise<void>
  getConversation: (id: string) => Promise<ConversationRecord | undefined>
  setConversationModel: (id: string, model: string) => Promise<void>

  /** 对话存储统计，用于设置页展示 */
  getStorageStats: () => Promise<StorageStats>

  /** 同步读取本地配置（electron-store），用于渲染进程启动时恢复状态 */
  getConfig: () => ConfigPatch
  setConfig: (patch: ConfigPatch) => void

  /** 订阅主进程推送，返回取消订阅函数 */
  onState: (
    channel: IpcEventChannel,
    callback: (payload: CommunicationPayload) => void
  ) => () => void

  /** 发起流式对话，返回取消函数（停止监听，不会再触发回调） */
  chatWithAgent: (
    options: AgentOptions,
    onChunk: (content: string) => void,
    onDone?: () => void,
    onError?: (message: string) => void
  ) => () => void
}
