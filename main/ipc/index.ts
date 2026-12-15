import { cancelChat, chatWithAgent } from '../agnet'
import {
  openDir,
  openExternal,
  selectDir,
  windowBasicAction
} from './basicAction'
import { exportBackup, importBackup } from './backupAction'
import {
  appendMessageAction,
  clearConversationsAction,
  createConversationAction,
  getConversationAction,
  getStorageStatsAction,
  listConversationMessagesAction,
  listConversationsAction,
  setConversationModelAction,
  setConversationVerbosityAction,
  updateMessageAction
} from './conversationAction'
import { getConfig, setConfig } from './configAction'
import { createWindow } from './createWindow'
import { collectIpcActions } from './define'
import { encryptKey } from './keyAction'
import { getCurrentWindowState, syncWindowState } from './syncWindowState'

/** 所有 IPC 动作平铺注册，窗口分组由 action 上声明的 scope 自动归类 */
export const ipcAction = collectIpcActions([
  windowBasicAction,
  createWindow,
  syncWindowState,
  getCurrentWindowState,
  chatWithAgent,
  cancelChat,
  encryptKey,
  getConfig,
  setConfig,
  exportBackup,
  importBackup,
  openDir,
  selectDir,
  openExternal,
  listConversationsAction,
  createConversationAction,
  listConversationMessagesAction,
  appendMessageAction,
  updateMessageAction,
  getConversationAction,
  setConversationModelAction,
  setConversationVerbosityAction,
  clearConversationsAction,
  getStorageStatsAction
])
