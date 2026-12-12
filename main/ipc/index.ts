import { cancelChat, chatWithAgent } from '../agnet'
import { openDir, selectDir, windowBasicAction } from './basicAction'
import {
  appendMessageAction,
  createConversationAction,
  getConversationAction,
  getStorageStatsAction,
  listConversationMessagesAction,
  listConversationsAction,
  setConversationModelAction,
  updateMessageAction
} from './conversationAction'
import {
  exportAppConfig,
  exportConfig,
  getConfig,
  importAppConfig,
  importConfig,
  setConfig
} from './configAction'
import { createWindow } from './createWindow'
import { collectIpcActions } from './define'
import { decryptStr, encryptStr } from './stringHandler'
import { getCurrentWindowState, syncWindowState } from './syncWindowState'

/** 所有 IPC 动作平铺注册，窗口分组由 action 上声明的 scope 自动归类 */
export const ipcAction = collectIpcActions([
  windowBasicAction,
  createWindow,
  syncWindowState,
  decryptStr,
  getCurrentWindowState,
  chatWithAgent,
  cancelChat,
  encryptStr,
  exportConfig,
  importConfig,
  getConfig,
  setConfig,
  importAppConfig,
  exportAppConfig,
  openDir,
  selectDir,
  listConversationsAction,
  createConversationAction,
  listConversationMessagesAction,
  appendMessageAction,
  updateMessageAction,
  getConversationAction,
  setConversationModelAction,
  getStorageStatsAction
])
