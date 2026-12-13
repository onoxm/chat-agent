import { ChatComposerWrap } from '@/components'
import { getModePrompt, PROMPT_MODES } from '@/constants/promptModes'
import { composeSystemPrompt } from '@/constants/verbosity'
import { useStore } from '@/store'
import { Message, ModelInfo, Verbosity } from '@types'
import { ArrowDownIcon, CopyIcon, SparkleIcon } from '@phosphor-icons/react'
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

/** 通知侧边栏重新拉取会话列表 */
const notifyConversationsChanged = () =>
  window.dispatchEvent(new Event('conversations-changed'))

/** 消息额外带上时间与生成模型，用于气泡下方与回答头部展示 */
type ChatMessage = Message & { createdAt?: number; model?: string }

/** 今天只显示时分，更早的消息补上日期 */
const formatMessageTime = (time?: number) => {
  if (!time) return ''

  const date = new Date(time)
  const pad = (value: number) => String(value).padStart(2, '0')
  const clock = `${pad(date.getHours())}:${pad(date.getMinutes())}`

  if (date.toDateString() === new Date().toDateString()) return clock

  return `${date.getMonth() + 1}月${date.getDate()}日 ${clock}`
}

export default () => {
  const { conversationId } = useParams()
  const navigate = useNavigate()
  const { defaultModel, providers, promptModes } = useStore([
    'defaultModel',
    'providers',
    'promptModes'
  ])

  const [model, setModel] = useState<ModelInfo>(() =>
    resolveModel(defaultModel, providers)
  )
  // 用户手动选择过模型后，空会话不再跟随全局默认模型
  const modelTouchedRef = useRef(false)

  // 模型列表变化（如修改口令后重新加密）时，同步选中模型的密文
  useEffect(() => {
    setModel(
      prev =>
        providers.find(
          item => item.label === prev.label && item.url === prev.url
        ) ?? prev
    )
  }, [providers])

  // 回到空会话时重新跟随默认模型
  useEffect(() => {
    if (conversationId === 'new') modelTouchedRef.current = false
  }, [conversationId])

  // 空会话且未手动选择时，跟随默认模型（含首次拿到 providers 的场景）
  useEffect(() => {
    if (conversationId !== 'new' || modelTouchedRef.current) return

    setModel(resolveModel(defaultModel, providers))
  }, [conversationId, defaultModel, providers])

  const handleSelectModel = (next: ModelInfo) => {
    modelTouchedRef.current = true
    setModel(next)
  }
  const [value, setValue] = useState('')
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [isStreaming, setIsStreaming] = useState(false)
  const [showToBottom, setShowToBottom] = useState(false)
  // 新会话页选择的提示词；null 表示使用默认「通用」模式
  const [draftPrompt, setDraftPrompt] = useState<string | null>(null)
  // 已有会话在数据库里记录的系统提示词，空串表示跟随默认「通用」模式
  const [conversationPrompt, setConversationPrompt] = useState('')
  // 回答详略程度，默认「详细」
  const [verbosity, setVerbosity] = useState<Verbosity>('detailed')

  const defaultPrompt = getModePrompt(promptModes, 'general')
  const modePrompts = PROMPT_MODES.map(mode => ({
    ...mode,
    prompt: getModePrompt(promptModes, mode.key)
  }))

  const activeSystemPrompt =
    conversationId === 'new'
      ? (draftPrompt ?? defaultPrompt)
      : conversationPrompt || defaultPrompt

  // 切换详略：新会话只在本地生效，发送时随创建落到数据库
  const handleVerbosityChange = (next: Verbosity) => {
    setVerbosity(next)

    if (conversationId && conversationId !== 'new') {
      void window.api.setConversationVerbosity(conversationId, next)
    }
  }

  const messagesRef = useRef<HTMLDivElement>(null)
  // 保存最新路由 id：从 "new" 跳转到真实 id 时，回调里捕获的 conversationId 仍是旧值
  const conversationIdRef = useRef(conversationId)
  conversationIdRef.current = conversationId
  // 组件卸载时取消流式监听，避免回调打到已卸载的组件
  const cancelStreamRef = useRef<(() => void) | null>(null)
  // 正在流式输出的 assistant 记录，结束时把完整内容回写数据库
  const pendingMessageRef = useRef<{ id: number; content: string } | null>(null)
  // 当前流式输出归属的会话，用于判断切换会话后是否还应显示「生成中」
  const streamingConversationRef = useRef<string | null>(null)
  // 新建会话跳转到真实 id 时跳过加载，避免覆盖正在输出的本地消息
  const skipLoadRef = useRef<string | null>(null)
  // 当前会话在数据库里记录的模型，用于判断是否需要更新
  const conversationModelRef = useRef('')

  const flushPendingMessage = () => {
    const pending = pendingMessageRef.current
    pendingMessageRef.current = null

    if (pending) void window.api.updateMessage(pending.id, pending.content)
  }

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
      flushPendingMessage()
      useStore.setState({ streamingConversationId: '' })
    },
    []
  )

  // 打开会话时从数据库加载消息；新建会话刚跳转过来的那次跳过
  useEffect(() => {
    if (!conversationId) return

    if (conversationId === 'new') {
      setMessages([])
      conversationModelRef.current = ''
      setConversationPrompt('')
      setDraftPrompt(null)
      setVerbosity('detailed')
      return
    }

    if (skipLoadRef.current === conversationId) {
      skipLoadRef.current = null
      return
    }

    let cancelled = false

    Promise.all([
      window.api.listConversationMessages(conversationId),
      window.api.getConversation(conversationId)
    ]).then(([records, conversation]) => {
      if (cancelled) return

      setMessages(
        records.map(({ role, content, createdAt, model: messageModel }) => ({
          role,
          content,
          createdAt,
          model: messageModel
        }))
      )

      // 恢复该会话最后使用的模型；找不到对应模型时显示默认模型
      conversationModelRef.current = conversation?.model ?? ''
      setConversationPrompt(conversation?.systemPrompt ?? '')
      setVerbosity(conversation?.verbosity ?? 'detailed')

      const matched = providers.find(item => item.label === conversation?.model)

      setModel(matched ?? resolveModel(defaultModel, providers))
    })

    return () => {
      cancelled = true
    }
  }, [conversationId])

  // 切换到别的会话时，原会话的流式状态不应带到当前界面
  useEffect(() => {
    if (streamingConversationRef.current !== conversationId) {
      setIsStreaming(false)
    }
  }, [conversationId])

  const handleSendMessage = async () => {
    if (!value || isStreaming || !conversationId || !model.label) return

    // 上一次仍在输出的会话先中止，并把已收到的内容落库
    cancelStreamRef.current?.()
    cancelStreamRef.current = null
    flushPendingMessage()
    useStore.setState({ streamingConversationId: '' })

    const userContent = value
    let targetId = conversationId

    if (conversationId === 'new') {
      const conversation = await window.api.createConversation({
        title: userContent.slice(0, 30),
        model: model.label,
        // 把新会话页的选择固化到会话，之后不再受全局默认变化影响
        systemPrompt: activeSystemPrompt,
        verbosity
      })

      targetId = conversation.id
      conversationModelRef.current = model.label
      setConversationPrompt(activeSystemPrompt)
      skipLoadRef.current = targetId
      streamingConversationRef.current = targetId
      navigate(`/chat/${targetId}`, { replace: true })
    }

    const history: Message[] = [
      ...messages,
      { role: 'user', content: userContent, createdAt: Date.now() }
    ]

    setValue('')
    // 先追加一条空的 assistant 消息，流式分片都往这条里拼
    setMessages([
      ...history,
      {
        role: 'assistant',
        content: '',
        model: model.label,
        createdAt: Date.now()
      }
    ])
    setIsStreaming(true)

    try {
      // 同一个会话切换过模型时同步到数据库，下次打开可以恢复
      if (
        conversationId !== 'new' &&
        conversationModelRef.current !== model.label
      ) {
        await window.api.setConversationModel(targetId, model.label)
        conversationModelRef.current = model.label
      }

      await window.api.appendMessage({
        conversationId: targetId,
        role: 'user',
        content: userContent
      })

      const assistantRecord = await window.api.appendMessage({
        conversationId: targetId,
        role: 'assistant',
        content: '',
        model: model.label
      })

      pendingMessageRef.current = { id: assistantRecord.id, content: '' }
    } catch {
      setMessages(history)
      setValue(userContent)
      setIsStreaming(false)
      streamingConversationRef.current = null
      useStore.setState({ streamingConversationId: '' })
      toast.error('对话保存失败，请检查存储目录')
      return
    }

    streamingConversationRef.current = targetId
    useStore.setState({ streamingConversationId: targetId })
    notifyConversationsChanged()

    cancelStreamRef.current = window.api.chatWithAgent(
      {
        model: model.label,
        url: model.url,
        systemPrompt: composeSystemPrompt(activeSystemPrompt, verbosity),
        messages: history
      },
      content => {
        const pending = pendingMessageRef.current
        if (pending) pending.content += content

        if (targetId !== conversationIdRef.current) return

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
        flushPendingMessage()
        streamingConversationRef.current = null
        useStore.setState({ streamingConversationId: '' })

        if (targetId !== conversationIdRef.current) return

        setIsStreaming(false)
        notifyConversationsChanged()
      },
      message => {
        const pending = pendingMessageRef.current

        if (pending) {
          pending.content = pending.content
            ? `${pending.content}\n请求失败：${message}`
            : `请求失败：${message}`
        }

        flushPendingMessage()
        streamingConversationRef.current = null
        useStore.setState({ streamingConversationId: '' })

        if (targetId !== conversationIdRef.current) return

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
        notifyConversationsChanged()
      }
    )
  }

  const handleCopyMessage = async (content: string) => {
    try {
      await navigator.clipboard.writeText(content)
      toast.success('已复制')
    } catch {
      toast.error('复制失败')
    }
  }

  useEffect(() => {
    if (!messagesRef.current) return
    messagesRef.current.scrollTop = messagesRef.current.scrollHeight
  }, [messages])

  return (
    <>
      {conversationId === 'new' ? (
        <NewConversationPanel
          systemPrompt={activeSystemPrompt}
          modes={modePrompts}
          onSelectMode={setDraftPrompt}
        />
      ) : (
        <div className="relative w-full flex-1 min-h-0">
          <div
            ref={messagesRef}
            onScroll={handleMessagesScroll}
            className="h-full w-full overflow-x-hidden overflow-y-auto scroll_vertical px-6 py-5"
          >
            <div className="mx-auto flex w-full max-w-[720px] flex-col">
              {messages.map(
                ({ role, content, createdAt, model: messageModel }, i) => {
                  const isThinking =
                    role === 'assistant' && content === '' && isStreaming
                  const isLast = i === messages.length - 1
                  // 历史消息没有记录模型时回退到当前选择，避免胶囊空着
                  const shownModel = messageModel || model.label

                  if (role === 'user')
                    return (
                      <div
                        key={i}
                        className="mb-6 flex flex-col items-end gap-1.25"
                      >
                        <p className="max-w-[78%] whitespace-pre-wrap wrap-break-word select-text rounded-[13px_13px_4px_13px] border border-brand-500/15 bg-brand-soft px-3.25 py-2.25 text-[13px] leading-[1.7] text-ink-900">
                          {content}
                        </p>

                        <span className="text-[10px] tabular-nums text-ink-400">
                          {formatMessageTime(createdAt)}
                        </span>
                      </div>
                    )

                  return (
                    <div key={i} className="mb-6">
                      <div className="mb-1.75 flex items-center gap-2">
                        <span className="flex size-6.5 shrink-0 items-center justify-center rounded-[8px] bg-linear-to-br from-brand-500 to-brand-700 text-white shadow-[0_5px_12px_-6px_rgba(92,102,227,0.8)]">
                          <SparkleIcon size={14} weight="fill" />
                        </span>

                        <span className="text-[12px] font-600 text-ink-900">
                          ChatAgent
                        </span>

                        {shownModel && (
                          <span className="rounded-full border border-line-200 bg-surface-base px-1.5 py-px text-[10px] font-500 text-ink-500">
                            {shownModel}
                          </span>
                        )}

                        <span className="ml-auto text-[10px] tabular-nums text-ink-400">
                          {formatMessageTime(createdAt)}
                        </span>
                      </div>

                      <div className="whitespace-pre-wrap wrap-break-word select-text text-[13px] leading-[1.85] text-ink-700">
                        {isThinking ? (
                          <span className="animate-pulse text-ink-400">
                            思考中…
                          </span>
                        ) : (
                          content
                        )}

                        {isStreaming && isLast && (
                          <span className="ml-0.5 inline-block h-3.5 w-1.5 animate-pulse rounded-[2px] bg-brand-500" />
                        )}
                      </div>

                      {!isThinking && content && !isStreaming && (
                        <div className="mt-2 flex items-center">
                          <button
                            type="button"
                            aria-label="复制回答"
                            onClick={() => handleCopyMessage(content)}
                            className="flex size-6.5 items-center justify-center rounded-[7px] text-ink-400 transition-colors hover:bg-surface-subtle hover:text-ink-700"
                          >
                            <CopyIcon size={14} />
                          </button>
                        </div>
                      )}
                    </div>
                  )
                }
              )}
            </div>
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
        setModel={handleSelectModel}
        isStreaming={isStreaming}
        message={value}
        onMessageChange={setValue}
        providers={providers}
        onSend={handleSendMessage}
        verbosity={verbosity}
        onVerbosityChange={handleVerbosityChange}
      />
    </>
  )
}
