export const CHANNELS = {
  WINDOW_ACTION: 'window-action',
  GET_CURRENT_WINDOW_STATE: 'get-current-window-state',

  CHAT_WITH_AGENT: 'chat-with-agent',
  CHAT_WITH_AGENT_STREAM: 'chat-with-agent-stream',
  CHAT_ABORT: 'chat-abort',

  CREATE_WINDOW: 'create-window',

  SEND_WINDOW_STATE: 'send-window-state',
  ON_WINDOW_STATE: 'on-window-state',

  ENCRYPT_KEY: 'encrypt-key',

  GET_CONFIG: 'get-config',
  SET_CONFIG: 'set-config',

  EXPORT_BACKUP: 'export-backup',
  IMPORT_BACKUP: 'import-backup',

  OPEN_DIR: 'open-dir',
  SELECT_DIR: 'select-dir',
  OPEN_EXTERNAL: 'open-external',

  LIST_CONVERSATIONS: 'list-conversations',
  CREATE_CONVERSATION: 'create-conversation',
  LIST_CONVERSATION_MESSAGES: 'list-conversation-messages',
  APPEND_MESSAGE: 'append-message',
  UPDATE_MESSAGE: 'update-message',
  GET_CONVERSATION: 'get-conversation',
  SET_CONVERSATION_MODEL: 'set-conversation-model',
  SET_CONVERSATION_VERBOSITY: 'set-conversation-verbosity',
  CLEAR_CONVERSATIONS: 'clear-conversations',
  GET_STORAGE_STATS: 'get-storage-stats'
} as const
