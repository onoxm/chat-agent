import {
  appendMessage,
  clearConversations,
  createConversation,
  getConversation,
  getStorageStats,
  listConversations,
  listMessages,
  setConversationModel,
  setConversationVerbosity,
  updateMessageContent
} from '@main/db'
import { CHANNELS } from '@types'
import { defineInvokeAction } from './define'

export const listConversationsAction = defineInvokeAction(
  CHANNELS.LIST_CONVERSATIONS,
  'main',
  () => listConversations()
)

export const createConversationAction = defineInvokeAction(
  CHANNELS.CREATE_CONVERSATION,
  'main',
  (_, params) => createConversation(params)
)

export const listConversationMessagesAction = defineInvokeAction(
  CHANNELS.LIST_CONVERSATION_MESSAGES,
  'main',
  (_, conversationId) => listMessages(conversationId)
)

export const appendMessageAction = defineInvokeAction(
  CHANNELS.APPEND_MESSAGE,
  'main',
  (_, params) => appendMessage(params)
)

export const updateMessageAction = defineInvokeAction(
  CHANNELS.UPDATE_MESSAGE,
  'main',
  (_, id, content) => updateMessageContent(id, content)
)

export const getConversationAction = defineInvokeAction(
  CHANNELS.GET_CONVERSATION,
  'main',
  (_, id) => getConversation(id)
)

export const setConversationModelAction = defineInvokeAction(
  CHANNELS.SET_CONVERSATION_MODEL,
  'main',
  (_, id, model) => setConversationModel(id, model)
)

export const setConversationVerbosityAction = defineInvokeAction(
  CHANNELS.SET_CONVERSATION_VERBOSITY,
  'main',
  (_, id, verbosity) => setConversationVerbosity(id, verbosity)
)

export const clearConversationsAction = defineInvokeAction(
  CHANNELS.CLEAR_CONVERSATIONS,
  'settings',
  () => clearConversations()
)

export const getStorageStatsAction = defineInvokeAction(
  CHANNELS.GET_STORAGE_STATS,
  'settings',
  () => getStorageStats()
)
