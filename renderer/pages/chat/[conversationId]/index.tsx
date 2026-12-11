import { ChatComposerWrap } from '@/components'
import { useStore } from '@/store'
import { Message, ModelInfo } from '@types'
import { ArrowDownIcon } from '@phosphor-icons/react'
import { toast } from 'ono-react-element'
import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { NewConversationPanel } from './NewConversationPanel'

// 尚未配置任何模型时的占位，避免直接读取 undefined 的字段
const EMPTY_MODEL: ModelInfo = { label: '', url: '', apiKey: '' }

// defaultModel 可能残留旧口令加密的 Key，优先使用模型列表里的最新数据
const resolveModel = (defaultModel: ModelInfo, providers: ModelInfo[]) =>
  providers.find(
    item => item.label === defaultModel.label && item.url === defaultModel.url
  ) ?? (defaultModel.label ? defaultModel : (providers[0] ?? EMPTY_MODEL))

export default () => {
  const { conversationId } = useParams()
  const navigate = useNavigate()
  const { defaultModel, providers, encryptionPassphrase } = useStore([
    'defaultModel',
    'providers',
    'encryptionPassphrase'
  ])

  const [model, setModel] = useState<ModelInfo>(() =>
    resolveModel(defaultModel, providers)
  )

  // 模型列表变化（如修改口令后重新加密）时，同步选中模型的密文
  useEffect(() => {
    setModel(
      prev =>
        providers.find(
          item => item.label === prev.label && item.url === prev.url
        ) ?? prev
    )
  }, [providers])
  const [value, setValue] = useState('')
  const [messages, setMessages] = useState<Message[]>([])
  const [isStreaming, setIsStreaming] = useState(false)
  const [decryptedApiKey, setDecryptedApiKey] = useState('')
  const [showToBottom, setShowToBottom] = useState(false)

  const messagesRef = useRef<HTMLDivElement>(null)
  // 保存最新路由 id：从 "new" 跳转到真实 id 时，回调里捕获的 conversationId 仍是旧值
  const conversationIdRef = useRef(conversationId)
  conversationIdRef.current = conversationId
  // 组件卸载时取消流式监听，避免回调打到已卸载的组件
  const cancelStreamRef = useRef<(() => void) | null>(null)

  // 距底部超过 100px 时显示「回到底部」按钮
  const handleMessagesScroll = () => {
    const el = messagesRef.current

    if (!el) return

    setShowToBottom(el.scrollHeight - el.scrollTop - el.clientHeight > 100)
  }

  const scrollToBottom = () => {
    const el = messagesRef.current

    if (!el) return

    el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' })
  }

  useEffect(
    () => () => {
      cancelStreamRef.current?.()
      cancelStreamRef.current = null
    },
    []
  )

  const handleSendMessage = async () => {
    if (!value || isStreaming || !conversationId || !model.label) return

    const currentConversationId =
      conversationId === 'new' ? crypto.randomUUID() : conversationId

    if (conversationId === 'new') navigate(`/chat/${currentConversationId}`)

    const currentMessages: Message[] = [
      ...messages,
      { role: 'user', content: value }
    ]
    setValue('')
    // 先追加一条空的 assistant 消息，流式分片都往这条里拼
    setMessages([...currentMessages, { role: 'assistant', content: '' }])
    setIsStreaming(true)

    cancelStreamRef.current?.()
    cancelStreamRef.current = window.api.chatWithAgent(
      {
        model: model.label,
        url: model.url,
        apiKey: decryptedApiKey,
        messages: currentMessages
      },
      content => {
        if (currentConversationId !== conversationIdRef.current) return

        setMessages(prev => {
          const next = [...prev]
          const last = next[next.length - 1]
          next[next.length - 1] = {
            ...last,
            content: last.content + content
          }
          return next
        })
      },
      () => {
        if (currentConversationId !== conversationIdRef.current) return

        setIsStreaming(false)
      },
      message => {
        if (currentConversationId !== conversationIdRef.current) return

        setMessages(prev => {
          const next = [...prev]
          const last = next[next.length - 1]
          next[next.length - 1] = {
            ...last,
            content: `${last.content}\n请求失败：${message}`
          }
          return next
        })
        setIsStreaming(false)
      }
    )
  }

  useEffect(() => {
    if (!messagesRef.current) return
    messagesRef.current.scrollTop = messagesRef.current.scrollHeight
  }, [messages])

  useEffect(() => {
    let cancelled = false

    const decrypt = async () => {
      if (!model.apiKey || !encryptionPassphrase) {
        setDecryptedApiKey('')
        return
      }

      try {
        const apiKey = await window.api.decryptStr(
          encryptionPassphrase,
          model.apiKey
        )

        if (!cancelled) setDecryptedApiKey(apiKey)
      } catch {
        if (cancelled) return

        setDecryptedApiKey('')
        toast.warning('API Key 解密失败，请在「模型」页重新填写')
      }
    }

    decrypt()

    return () => {
      cancelled = true
    }
  }, [model.apiKey, encryptionPassphrase])

  return (
    <>
      {conversationId === 'new' ? (
        <NewConversationPanel onPickPrompt={setValue} />
      ) : (
        <div className="relative w-full flex-1 min-h-0">
          <div
            ref={messagesRef}
            onScroll={handleMessagesScroll}
            className="h-full w-full flex flex-col gap-2 p-4 overflow-x-hidden overflow-y-auto scroll-smooth"
          >
            {messages.map(({ role, content }, i) => {
              const isThinking =
                role === 'assistant' && content === '' && isStreaming

              return (
                <p className="select-text" key={i}>
                  <strong>{role}:</strong>{' '}
                  {isThinking ? (
                    <span className="text-ink-400 animate-pulse">思考中…</span>
                  ) : (
                    content
                  )}
                </p>
              )
            })}
          </div>

          {showToBottom && (
            <button
              type="button"
              onClick={scrollToBottom}
              aria-label="滚动到底部"
              className="absolute bottom-4 left-1/2 flex size-8 -translate-x-1/2 items-center justify-center rounded-full border border-line-200 bg-surface-base text-ink-500 shadow-[0_6px_18px_-8px_rgba(23,26,33,0.35)] transition hover:border-brand-500 hover:text-ink-900"
            >
              <ArrowDownIcon size={16} />
            </button>
          )}
        </div>
      )}

      <ChatComposerWrap
        model={model}
        setModel={setModel}
        isStreaming={isStreaming}
        message={value}
        onMessageChange={setValue}
        providers={providers}
        onSend={handleSendMessage}
      />
    </>
  )
}
