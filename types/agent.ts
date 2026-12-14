export type Role = 'user' | 'assistant'
export type Message = { role: Role; content: string }

export interface AgentOptions {
  model: string
  url: string
  apiKey: string
  messages: Message[]
}

/** 渲染进程发起的请求只包含模型标识与系统提示词，apiKey 由主进程从配置中解密补齐 */
export interface ChatRequestPayload {
  model: string
  url: string
  systemPrompt: string
  messages: Message[]
}

/** 主进程收到的流式请求参数，requestId 用于把响应分片对应回渲染进程的那次请求 */
export interface ChatRequestOptions extends ChatRequestPayload {
  requestId: string
}

/** 请求失败的归一化分类，渲染进程据此决定展示方式 */
export type ChatErrorCode =
  | 'timeout'
  | 'network'
  | 'auth'
  | 'rate_limit'
  | 'server'
  | 'bad_request'
  | 'canceled'
  | 'unknown'

/** 结构化错误信息：保留原始文案，同时给出可判定的分类与重试建议 */
export interface ChatError {
  code: ChatErrorCode
  /** HTTP 状态码，连接层错误时缺省 */
  status?: number
  /** 是否建议直接重试 */
  retryable: boolean
  message: string
}

/** 主进程推送给渲染进程的流式消息 */
export type ChatStreamPayload =
  | { requestId: string; type: 'chunk'; content: string }
  | { requestId: string; type: 'done' }
  | ({ requestId: string; type: 'error' } & ChatError)
