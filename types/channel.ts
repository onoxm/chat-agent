export const CHANNELS = {
  WINDOW_ACTION: 'window-action',
  GET_CURRENT_WINDOW_STATE: 'get-current-window-state',

  CHAT_WITH_AGENT: 'chat-with-agent',
  CHAT_WITH_AGENT_STREAM: 'chat-with-agent-stream',
  CHAT_ABORT: 'chat-abort',

  CREATE_WINDOW: 'create-window',

  SEND_WINDOW_STATE: 'send-window-state',
  ON_WINDOW_STATE: 'on-window-state',

  ENCRYPT_STR: 'encrypt-str',
  DECRYPT_STR: 'decrypt-str',

  IMPORT_CONFIG: 'import-config',
  EXPORT_CONFIG: 'export-config',

  GET_CONFIG: 'get-config',
  SET_CONFIG: 'set-config',

  IMPORT_APP_CONFIG: 'import-app-config',
  EXPORT_APP_CONFIG: 'export-app-config',

  OPEN_DIR: 'open-dir',
  SELECT_DIR: 'select-dir',

  LIST_CONVERSATIONS: 'list-conversations',
  CREATE_CONVERSATION: 'create-conversation',
  LIST_CONVERSATION_MESSAGES: 'list-conversation-messages',
  APPEND_MESSAGE: 'append-message',
  UPDATE_MESSAGE: 'update-message',
  GET_CONVERSATION: 'get-conversation',
  SET_CONVERSATION_MODEL: 'set-conversation-model',
  GET_STORAGE_STATS: 'get-storage-stats'
} as const
