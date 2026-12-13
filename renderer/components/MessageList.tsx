import { ArrowDownIcon, CopyIcon, SparkleIcon } from '@phosphor-icons/react'
import type { Message } from '@types'
import { toast } from 'ono-react-element'
import { useEffect, useRef, useState } from 'react'

/** 消息额外带上时间与生成模型，用于气泡下方与回答头部展示 */
export type ChatMessage = Message & { createdAt?: number; model?: string }

interface MessageListProps {
  messages: ChatMessage[]
  /** 历史消息没有记录模型时的回退展示 */
  modelLabel: string
  isStreaming: boolean
}

/** 今天只显示时分，更早的消息补上日期 */
const formatMessageTime = (time?: number) => {
  if (!time) return ''

  const date = new Date(time)
  const pad = (value: number) => String(value).padStart(2, '0')
  const clock = `${pad(date.getHours())}:${pad(date.getMinutes())}`

  if (date.toDateString() === new Date().toDateString()) return clock

  return `${date.getMonth() + 1}月${date.getDate()}日 ${clock}`
}

export const MessageList = ({
  messages,
  modelLabel,
  isStreaming
}: MessageListProps) => {
  const containerRef = useRef<HTMLDivElement>(null)
  const [showToBottom, setShowToBottom] = useState(false)

  // 距底部超过 100px 时显示「回到底部」按钮
  const handleScroll = () => {
    const el = containerRef.current

    if (!el) return

    setShowToBottom(el.scrollHeight - el.scrollTop - el.clientHeight > 100)
  }

  const scrollToBottom = () => {
    const el = containerRef.current

    if (!el) return

    el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' })
  }

  const handleCopy = async (content: string) => {
    try {
      await navigator.clipboard.writeText(content)
      toast.success('已复制')
    } catch {
      toast.error('复制失败')
    }
  }

  // 消息变化（含流式分片）时跟随到底部
  useEffect(() => {
    if (!containerRef.current) return

    containerRef.current.scrollTop = containerRef.current.scrollHeight
  }, [messages])

  return (
    <div className="relative w-full flex-1 min-h-0">
      <div
        ref={containerRef}
        onScroll={handleScroll}
        className="h-full w-full overflow-x-hidden overflow-y-auto scroll_vertical px-6 py-5"
      >
        <div className="mx-auto flex w-full max-w-[720px] flex-col">
          {messages.map(
            ({ role, content, createdAt, model: messageModel }, i) => {
              const isThinking =
                role === 'assistant' && content === '' && isStreaming
              const isLast = i === messages.length - 1
              // 历史消息没有记录模型时回退到当前选择，避免胶囊空着
              const shownModel = messageModel || modelLabel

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
                        onClick={() => handleCopy(content)}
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
  )
}
