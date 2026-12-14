import { SystemMessage } from '@langchain/core/messages'
import {
  ChatPromptTemplate,
  MessagesPlaceholder
} from '@langchain/core/prompts'
import { StateGraph } from '@langchain/langgraph'
import { CHANNELS, type ChatError, type ChatStreamPayload } from '@types'
import { AIMessage, BaseMessage, HumanMessage } from 'langchain'
import { z } from 'zod/v4'
import { resolveProviderApiKey } from '../security'
import { defineSendAction } from '../ipc/define'
import { createModel } from './agent'

const schema = z.object({
  messages: z.array(z.custom<BaseMessage>()),
  llmCalls: z.number().optional()
})

type TState = z.infer<typeof schema>

/** 正在进行的流式请求，用于响应渲染进程的取消操作 */
const controllers = new Map<string, AbortController>()

/** 本地模型被关掉、网络断开时连接都可能一直挂着，超过这个时长没有新分片就中断并报错 */
const IDLE_TIMEOUT = 60_000

const TIMEOUT_MESSAGE = '长时间未收到响应，请检查网络连接或模型服务是否可用'

/** 把 SDK / 连接层抛出的错误归一成可判定的分类，供渲染进程决定展示方式 */
const classifyError = (error: unknown): Omit<ChatError, 'message'> => {
  const status =
    typeof (error as { status?: unknown })?.status === 'number'
      ? (error as { status: number }).status
      : undefined

  // fetch 连接失败时状态码缺失，错误码藏在 cause 里
  const detail = [
    error instanceof Error ? error.message : String(error),
    (error as { code?: string })?.code,
    (error as { cause?: { code?: string } })?.cause?.code
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase()

  if (status === 401 || status === 403)
    return { code: 'auth', status, retryable: false }

  if (status === 429) return { code: 'rate_limit', status, retryable: true }
  if (status !== undefined && status >= 500)
    return { code: 'server', status, retryable: true }
  if (status !== undefined && status >= 400)
    return { code: 'bad_request', status, retryable: false }

  if (
    /econn|enotfound|eai_again|etimedout|fetch failed|socket hang up|network/.test(
      detail
    )
  )
    return { code: 'network', retryable: true }

  if (/timeout|timed out/.test(detail))
    return { code: 'timeout', retryable: true }

  return { code: 'unknown', retryable: true }
}

export const hasRunningChat = () => controllers.size > 0

export const cancelAllChats = () => {
  for (const controller of controllers.values()) controller.abort()
}

export const cancelChat = defineSendAction(
  CHANNELS.CHAT_ABORT,
  'main',
  (_, requestId) => {
    controllers.get(requestId)?.abort()
  }
)

export const chatWithAgent = defineSendAction(
  CHANNELS.CHAT_WITH_AGENT,
  'main',
  async (event, { messages, requestId, systemPrompt, ...rest }) => {
    const send = (payload: ChatStreamPayload) =>
      event.sender.send(CHANNELS.CHAT_WITH_AGENT_STREAM, payload)

    const controller = new AbortController()
    controllers.set(requestId, controller)

    // 区分「用户取消」与「超时中断」，两者都不该再向渲染进程推分片
    let timedOut = false
    let idleTimer: ReturnType<typeof setTimeout> | null = null

    const clearIdleTimer = () => {
      if (idleTimer) clearTimeout(idleTimer)
      idleTimer = null
    }

    // 每次收到分片都重置计时；连接建立、首 token 和流式过程中的停顿都受它保护
    const resetIdleTimer = () => {
      clearIdleTimer()
      idleTimer = setTimeout(() => {
        timedOut = true
        controller.abort()
      }, IDLE_TIMEOUT)
    }

    resetIdleTimer()

    // 窗口被关闭时一并中断推理，避免无人消费的请求继续占用算力
    event.sender.once('destroyed', () => controller.abort())

    try {
      // 直接用 SystemMessage 而非模板，避免用户提示词里的花括号被当成变量
      const system = systemPrompt.trim()
      const pt = ChatPromptTemplate.fromMessages([
        ...(system ? [new SystemMessage(system)] : []),
        new MessagesPlaceholder('messages')
      ])

      // apiKey 只存在于主进程：按模型标识从配置中读取并解密
      const apiKey = resolveProviderApiKey(rest.model, rest.url)

      const chain = pt.pipe(createModel({ ...rest, apiKey }))

      async function llmNode(state: TState) {
        const stream = await chain.stream(
          {
            messages: state.messages
          },
          { signal: controller.signal }
        )

        let fullText = ''

        for await (const chunk of stream) {
          const content = typeof chunk.content === 'string' ? chunk.content : ''

          if (!content) continue

          fullText += content
          send({ requestId, type: 'chunk', content })
          resetIdleTimer()
        }

        return {
          messages: [...state.messages, new AIMessage(fullText)],
          llmCalls: (state.llmCalls ?? 0) + 1
        }
      }

      const graph = new StateGraph(schema)
        .addNode('llm', llmNode)
        .addEdge('__start__', 'llm')
        .addEdge('llm', '__end__')
        .compile()

      await graph.invoke({
        messages: messages.map(({ role, content }) =>
          role === 'user' ? new HumanMessage(content) : new AIMessage(content)
        )
      })

      // 用户主动取消时不再回传分片；超时中断要告知渲染进程
      if (controller.signal.aborted) {
        send(
          timedOut
            ? {
                requestId,
                type: 'error',
                code: 'timeout',
                retryable: true,
                message: TIMEOUT_MESSAGE
              }
            : {
                requestId,
                type: 'error',
                code: 'canceled',
                retryable: true,
                message: '已停止生成'
              }
        )
        return
      }

      send({ requestId, type: 'done' })
    } catch (error) {
      if (timedOut) {
        send({
          requestId,
          type: 'error',
          code: 'timeout',
          retryable: true,
          message: TIMEOUT_MESSAGE
        })
        return
      }

      if (controller.signal.aborted) {
        send({
          requestId,
          type: 'error',
          code: 'canceled',
          retryable: true,
          message: '已停止生成'
        })
        return
      }

      send({
        requestId,
        type: 'error',
        ...classifyError(error),
        message: error instanceof Error ? error.message : String(error)
      })
    } finally {
      clearIdleTimer()
      controllers.delete(requestId)
    }
  }
)
