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

/** 主进程推送给渲染进程的流式消息 */
export type ChatStreamPayload =
  | { requestId: string; type: 'chunk'; content: string }
  | { requestId: string; type: 'done' }
  | { requestId: string; type: 'error'; message: string }
