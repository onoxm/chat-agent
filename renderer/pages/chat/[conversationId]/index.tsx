import {
  ChatComposerWrap,
  flattenProviders,
  isSameModel,
  MessageList,
  toast,
  type ChatMessage
} from '@/components'
import { composeSystemPrompt, getModePrompt, PROMPT_MODES } from '@/constants'
import { useStore } from '@/store'
import {
  Verbosity,
  type ChatError,
  type ModelOption,
  type ProviderInfo,
  type ProviderModelRef
} from '@types'
import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { NewConversationPanel } from './NewConversationPanel'

// 尚未配置任何模型时的占位，避免直接读取 undefined 的字段
const EMPTY_MODEL: ModelOption = { label: '', url: '', apiKey: '' }

// 默认模型只记录引用，按供应商 + 模型 id 在摊平列表里定位；找不到时退回第一个可用模型
const resolveModel = (
  defaultProvider: ProviderModelRef,
  providers: ProviderInfo[]
): ModelOption => {
  const options = flattenProviders(providers)

  return (
    options.find(item => isSameModel(item, defaultProvider)) ??
    options[0] ??
    EMPTY_MODEL
  )
}

/** 通知侧边栏重新拉取会话列表 */
const notifyConversationsChanged = () =>
  window.dispatchEvent(new Event('conversations-changed'))

export default () => {
  const { conversationId } = useParams()
  const navigate = useNavigate()
  const { defaultProvider, providers, promptModes } = useStore([
    'defaultProvider',
    'providers',
    'promptModes'
  ])

  const [model, setModel] = useState<ModelOption>(() =>
    resolveModel(defaultProvider, providers)
  )
  // 用户手动选择过模型后，空会话不再跟随全局默认模型
  const modelTouchedRef = useRef(false)

  // 模型列表变化（如修改口令后重新加密）时，同步选中模型的最新字段
  useEffect(() => {
    setModel(
      prev =>
        flattenProviders(providers).find(item => isSameModel(item, prev)) ??
        prev
    )
  }, [providers])

  // 回到空会话时重新跟随默认模型
  useEffect(() => {
    if (conversationId === 'new') modelTouchedRef.current = false
  }, [conversationId])

  // 空会话且未手动选择时，跟随默认模型（含首次拿到 providers 的场景）
  useEffect(() => {
    if (conversationId !== 'new' || modelTouchedRef.current) return

    setModel(resolveModel(defaultProvider, providers))
  }, [conversationId, defaultProvider, providers])

  const handleSelectModel = (next: ModelOption) => {
    modelTouchedRef.current = true
    setModel(next)
  }
  const [value, setValue] = useState('')
  // 输入草稿按会话保存，切换会话时各自恢复，仅本次运行内有效
  const draftsRef = useRef(new Map<string, string>())
  const lastConversationRef = useRef(conversationId)

  useEffect(() => {
    const previous = lastConversationRef.current

    if (previous === conversationId) return

    lastConversationRef.current = conversationId

    // 先保存上一会话的输入，再加载目标会话的草稿
    if (previous) draftsRef.current.set(previous, value)

    setValue(
      conversationId ? (draftsRef.current.get(conversationId) ?? '') : ''
    )
  }, [conversationId, value])

  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [isStreaming, setIsStreaming] = useState(false)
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
        records
          // 失败请求可能留下空内容的 assistant 消息，加载时直接跳过
          .filter(({ role, content }) => role === 'user' || Boolean(content))
          .map(({ role, content, createdAt, model: messageModel }) => ({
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

      const matched = flattenProviders(providers).find(
        item => item.label === conversation?.model
      )

      setModel(matched ?? resolveModel(defaultProvider, providers))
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

  // baseMessages 用于失败重试：以去掉失败回答后的历史重新提问
  const handleSendMessage = async (
    content?: string,
    baseMessages = messages
  ) => {
    // 发送按钮可能把点击事件传进来，只接受字符串内容
    const userContent = typeof content === 'string' ? content : value

    if (!userContent || isStreaming || !conversationId || !model.label) return

    // 上一次仍在输出的会话先中止，并把已收到的内容落库
    cancelStreamRef.current?.()
    cancelStreamRef.current = null
    flushPendingMessage()
    useStore.setState({ streamingConversationId: '' })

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
      // 新会话创建后输入会清空：提前把草稿指针移到新会话，避免已发送内容残留为「新对话」草稿
      draftsRef.current.delete('new')
      lastConversationRef.current = targetId
      streamingConversationRef.current = targetId
      navigate(`/chat/${targetId}`, { replace: true })
    }

    const history: ChatMessage[] = [
      // 失败留下的空 assistant 消息不参与上下文
      ...baseMessages
        .filter(item => item.role === 'user' || item.content)
        .map(({ role, content }) => ({ role, content })),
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
        status: 'streaming',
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

        setMessages(prev => {
          const next = [...prev]
          const last = next[next.length - 1]

          if (last?.role === 'assistant') {
            next[next.length - 1] = { ...last, status: 'done' }
          }

          return next
        })
        setIsStreaming(false)
        notifyConversationsChanged()
      },
      (error: ChatError) => {
        // 已收到的分片照常落库，失败信息单独挂在消息状态上
        flushPendingMessage()
        streamingConversationRef.current = null
        useStore.setState({ streamingConversationId: '' })

        if (targetId !== conversationIdRef.current) return

        setMessages(prev => {
          const next = [...prev]
          const last = next[next.length - 1]

          if (last?.role === 'assistant') {
            next[next.length - 1] = {
              ...last,
              status: error.code === 'canceled' ? 'canceled' : 'error',
              error
            }
          }

          return next
        })
        setIsStreaming(false)
        notifyConversationsChanged()
      }
    )
  }

  // 生成中主动停止：中断推理，已收到的分片照常落库
  const handleStop = () => {
    cancelStreamRef.current?.()
    cancelStreamRef.current = null
    flushPendingMessage()
    streamingConversationRef.current = null
    useStore.setState({ streamingConversationId: '' })
    setIsStreaming(false)

    setMessages(prev => {
      const next = [...prev]
      const last = next[next.length - 1]

      if (last?.role === 'assistant' && last.status === 'streaming') {
        next[next.length - 1] = { ...last, status: 'canceled' }
      }

      return next
    })
    notifyConversationsChanged()
  }

  // 重新生成：去掉失败的 assistant 消息，用上一条用户消息重新提问
  const handleRetry = (index: number) => {
    const question = messages
      .slice(0, index)
      .reverse()
      .find(item => item.role === 'user')

    if (!question) return

    const base = messages.slice(0, index)
    const trimmed =
      base[base.length - 1]?.role === 'user' ? base.slice(0, -1) : base

    void handleSendMessage(question.content, trimmed)
  }

  const handleResetValue = (content: string) => {
    setValue(v => v + content)
    toast.success('已添加到输入框')
  }

  return (
    <>
      {conversationId === 'new' ? (
        <NewConversationPanel
          systemPrompt={activeSystemPrompt}
          modes={modePrompts}
          onSelectMode={setDraftPrompt}
        />
      ) : (
        <MessageList
          messages={messages}
          modelLabel={model.label}
          onResetValue={handleResetValue}
          onRetry={handleRetry}
        />
      )}

      <ChatComposerWrap
        model={model}
        setModel={handleSelectModel}
        isStreaming={isStreaming}
        message={value}
        onMessageChange={setValue}
        providers={flattenProviders(providers)}
        onSend={handleSendMessage}
        onStop={handleStop}
        verbosity={verbosity}
        onVerbosityChange={handleVerbosityChange}
      />
    </>
  )
}
