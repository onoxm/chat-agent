import type { Role } from './agent'

/** 会话记录，时间均为毫秒时间戳 */
/** 回答详略程度：详细为默认，简洁会追加风格指令 */
export type Verbosity = 'detailed' | 'concise'

export interface ConversationRecord {
  id: string
  title: string
  /** 最后一次使用的模型 label，空串表示未记录 */
  model: string
  /** 会话使用的系统提示词，空串表示跟随默认「通用」模式 */
  systemPrompt: string
  /** 回答详略程度 */
  verbosity: Verbosity
  createdAt: number
  updatedAt: number
}

/** 消息记录，id 自增即会话内顺序 */
export interface MessageRecord {
  id: number
  conversationId: string
  role: Role
  content: string
  /** 生成该条回答使用的模型，空串表示历史数据未记录 */
  model: string
  createdAt: number
}

export interface CreateConversationParams {
  title?: string
  model?: string
  systemPrompt?: string
  verbosity?: Verbosity
}

export interface AppendMessageParams {
  conversationId: string
  role: Role
  content?: string
  /** 仅 assistant 消息需要，记录生成该回答的模型 */
  model?: string
}

/** 对话存储的统计信息，sizeBytes 包含 WAL 等附属文件 */
export interface StorageStats {
  conversations: number
  messages: number
  sizeBytes: number
}
