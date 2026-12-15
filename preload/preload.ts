// preload.js
import {
  CHANNELS,
  type ChatStreamPayload,
  type CommunicationPayload,
  type ConfigPatch,
  type ElectronAPI,
  type IpcEventChannel,
  type IpcInvokeChannel,
  type IpcInvokeMap,
  type IpcSendChannel,
  type IpcSendMap
} from '@types'
import { contextBridge, ipcRenderer, type IpcRendererEvent } from 'electron'

const apiKey = 'api'

// ipcRenderer.invoke 抛出的错误会被 Electron 包上 "Error invoking remote method '<channel>':" 前缀，
// 这里统一剥离，渲染进程只需关心主进程给出的错误信息
const REMOTE_ERROR_PREFIX =
  /^Error invoking remote method '[^']+': (?:Error: )?/

const invoke = async <C extends IpcInvokeChannel>(
  channel: C,
  ...args: IpcInvokeMap[C]['args']
): Promise<IpcInvokeMap[C]['result']> => {
  try {
    return await ipcRenderer.invoke(channel, ...args)
  } catch (error) {
    const message =
      error instanceof Error ? error.message : String(error ?? '请求失败')

    throw new Error(message.replace(REMOTE_ERROR_PREFIX, ''))
  }
}

const send = <C extends IpcSendChannel>(
  channel: C,
  ...args: IpcSendMap[C]['args']
) => ipcRenderer.send(channel, ...args)

const api: ElectronAPI = {
  windowAction: (action, state) => send(CHANNELS.WINDOW_ACTION, action, state),
  createWindow: windowName => send(CHANNELS.CREATE_WINDOW, windowName),
  getCurrentWindowState: state =>
    invoke(CHANNELS.GET_CURRENT_WINDOW_STATE, state),

  sendState: (target, type, data) =>
    send(CHANNELS.SEND_WINDOW_STATE, target, type, data),
  onState: (
    channel: IpcEventChannel,
    callback: (payload: CommunicationPayload) => void
  ) => {
    const listener = (
      _event: IpcRendererEvent,
      payload: CommunicationPayload
    ) => callback(payload)

    ipcRenderer.on(channel, listener)

    return () => ipcRenderer.removeListener(channel, listener)
  },

  encryptKey: plain => invoke(CHANNELS.ENCRYPT_KEY, plain),
  exportBackup: password => invoke(CHANNELS.EXPORT_BACKUP, password),
  importBackup: password => invoke(CHANNELS.IMPORT_BACKUP, password),

  openDir: path => invoke(CHANNELS.OPEN_DIR, path),
  selectDir: path => invoke(CHANNELS.SELECT_DIR, path),
  openExternal: url => invoke(CHANNELS.OPEN_EXTERNAL, url),

  listConversations: () => invoke(CHANNELS.LIST_CONVERSATIONS),
  createConversation: params => invoke(CHANNELS.CREATE_CONVERSATION, params),
  listConversationMessages: conversationId =>
    invoke(CHANNELS.LIST_CONVERSATION_MESSAGES, conversationId),
  appendMessage: params => invoke(CHANNELS.APPEND_MESSAGE, params),
  updateMessage: (id, content) => invoke(CHANNELS.UPDATE_MESSAGE, id, content),
  getConversation: id => invoke(CHANNELS.GET_CONVERSATION, id),
  setConversationModel: (id, model) =>
    invoke(CHANNELS.SET_CONVERSATION_MODEL, id, model),
  setConversationVerbosity: (id, verbosity) =>
    invoke(CHANNELS.SET_CONVERSATION_VERBOSITY, id, verbosity),
  clearConversations: () => invoke(CHANNELS.CLEAR_CONVERSATIONS),
  getStorageStats: () => invoke(CHANNELS.GET_STORAGE_STATS),

  // 启动时需同步拿到配置，才能在建 store 时完成状态恢复
  getConfig: () => ipcRenderer.sendSync(CHANNELS.GET_CONFIG) as ConfigPatch,
  setConfig: patch => send(CHANNELS.SET_CONFIG, patch),

  chatWithAgent: (options, onChunk, onDone, onError) => {
    const requestId = `${Date.now()}-${Math.random().toString(36).slice(2)}`

    const listener = (_event: IpcRendererEvent, payload: ChatStreamPayload) => {
      if (payload.requestId !== requestId) return

      if (payload.type === 'chunk') {
        onChunk(payload.content)
        return
      }

      remove()

      if (payload.type === 'done') onDone?.()
      else onError?.(payload)
    }

    const remove = () =>
      ipcRenderer.removeListener(CHANNELS.CHAT_WITH_AGENT_STREAM, listener)

    ipcRenderer.on(CHANNELS.CHAT_WITH_AGENT_STREAM, listener)
    send(CHANNELS.CHAT_WITH_AGENT, { ...options, requestId })

    // 取消时既要停止监听，也要通知主进程中断推理
    return () => {
      remove()
      send(CHANNELS.CHAT_ABORT, requestId)
    }
  }
}

// 使用 contextBridge 安全地暴露有限、具体的 API
contextBridge.exposeInMainWorld(apiKey, api)
