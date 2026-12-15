import type { IpcMainEvent, IpcMainInvokeEvent } from 'electron'
import type { InitialStateType } from '@/store'
import type { ChatError, ChatRequestOptions, ChatRequestPayload } from './agent'
import { CHANNELS } from './channel'
import type { CommunicationPayload, CommunicationType } from './communication'
import type { BackupRestoreResult, ConfigPatch } from './config'
import type {
  AppendMessageParams,
  ConversationRecord,
  CreateConversationParams,
  MessageRecord,
  StorageStats,
  Verbosity
} from './db'
import type { WindowAction } from './window-action'
import type { WindowName } from './window-name'

/** 渲染进程 invoke（有返回值）的通道契约，键直接引用 CHANNELS */
export type IpcInvokeMap = {
  [CHANNELS.GET_CURRENT_WINDOW_STATE]: {
    args: [state: 'maximized']
    result: boolean | undefined
  }
  [CHANNELS.ENCRYPT_KEY]: {
    args: [plain: string]
    result: string
  }
  [CHANNELS.EXPORT_BACKUP]: {
    args: [password: string]
    result: string
  }
  [CHANNELS.IMPORT_BACKUP]: {
    args: [password: string]
    result: BackupRestoreResult | null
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
  [CHANNELS.OPEN_EXTERNAL]: {
    args: [url: string]
    result: void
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
  [CHANNELS.CLEAR_CONVERSATIONS]: {
    args: []
    result: void
  }
  [CHANNELS.SET_CONVERSATION_VERBOSITY]: {
    args: [id: string, verbosity: Verbosity]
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

type AnyIpcInvokeAction = {
  [C in IpcInvokeChannel]: IpcInvokeActionOf<C>
}[IpcInvokeChannel]

type AnyIpcSendAction = {
  [C in IpcSendChannel]: IpcSendActionOf<C>
}[IpcSendChannel]

export type AnyIpcAction = AnyIpcInvokeAction | AnyIpcSendAction

/** 已完成分组的注册表：on 对应 ipcMain.on，handle 对应 ipcMain.handle */
interface IpcMainActions {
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

  /** 用系统密钥服务加密 API Key，返回本机密文；明文不落渲染进程状态 */
  encryptKey: (plain: string) => Promise<string>
  /** 导出加密备份，返回写入路径；取消时返回空串 */
  exportBackup: (password: string) => Promise<string>
  /** 导入加密备份，取消时返回 null */
  importBackup: (password: string) => Promise<BackupRestoreResult | null>

  /** 打开目录（传空串时打开桌面），返回空串表示成功 */
  openDir: (path: string) => Promise<string>
  /** 选择目录（传空串时默认定位到桌面），返回空串表示取消 */
  selectDir: (path: string) => Promise<string>
  /** 用系统默认浏览器打开外链，仅放行 http/https/mailto */
  openExternal: (url: string) => Promise<void>

  listConversations: () => Promise<ConversationRecord[]>
  createConversation: (
    params?: CreateConversationParams
  ) => Promise<ConversationRecord>
  listConversationMessages: (conversationId: string) => Promise<MessageRecord[]>
  appendMessage: (params: AppendMessageParams) => Promise<MessageRecord>
  updateMessage: (id: number, content: string) => Promise<void>
  getConversation: (id: string) => Promise<ConversationRecord | undefined>
  setConversationModel: (id: string, model: string) => Promise<void>
  setConversationVerbosity: (id: string, verbosity: Verbosity) => Promise<void>
  /** 清空全部会话与消息，不可恢复 */
  clearConversations: () => Promise<void>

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
    options: ChatRequestPayload,
    onChunk: (content: string) => void,
    onDone?: () => void,
    onError?: (error: ChatError) => void
  ) => () => void
}
