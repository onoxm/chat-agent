import { SystemMessage } from '@langchain/core/messages'
import {
  ChatPromptTemplate,
  MessagesPlaceholder
} from '@langchain/core/prompts'
import { StateGraph } from '@langchain/langgraph'
import { CHANNELS, type ChatStreamPayload } from '@types'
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

      // 用户主动取消时不再回传任何事件
      if (controller.signal.aborted) return

      send({ requestId, type: 'done' })
    } catch (error) {
      if (controller.signal.aborted) return

      send({
        requestId,
        type: 'error',
        message: error instanceof Error ? error.message : String(error)
      })
    } finally {
      controllers.delete(requestId)
    }
  }
)
