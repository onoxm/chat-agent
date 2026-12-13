import { chainClassNames, useTruncated } from 'ono-react-element'
import { Tooltip } from './Tooltip'

interface Conversation {
  id: string
  title: string
  time?: string
}

interface ConversationGroupProps {
  activeId?: string
  /** 正在流式输出的会话 id，对应项显示呼吸动画 */
  streamingId?: string
  groupTitle: string
  conversations: Conversation[]
  onClick: (id: string) => void
}

export const ConversationGroup = ({
  onClick,
  activeId,
  streamingId,
  groupTitle,
  conversations
}: ConversationGroupProps) => {
  const { ref, truncated } = useTruncated<HTMLSpanElement>()

  return (
    <div className="flex flex-col gap-1.25">
      <p className="mt-3.5 px-2 text-[10.5px] font-600 tracking-[0.06em] text-ink-400">
        {groupTitle}
      </p>

      {conversations.map(({ title, time, id }) => {
        const active = activeId === id

        return (
          <Tooltip key={id} content={title} disabled={!truncated}>
            <button
              type="button"
              aria-current={active ? 'page' : undefined}
              className={chainClassNames(
                'flex h-[34px] items-center justify-between gap-1.5 rounded-[8px] px-2 text-left transition-colors',
                active
                  ? 'bg-brand-soft font-500 shadow-[inset_2px_0_0_var(--color-brand-solid)]'
                  : 'hover:bg-surface-subtle'
              )}
              onClick={() => onClick(id)}
            >
              <span
                ref={ref}
                className={chainClassNames(
                  'flex-1 min-w-0 text-start truncate text-[12.5px]',
                  active ? 'text-brand-700' : 'text-ink-700'
                )}
              >
                {title}
              </span>

              {(time || streamingId === id) && (
                <span
                  className={chainClassNames(
                    'flex shrink-0 items-center gap-1 text-[10px] tabular-nums',
                    active ? 'text-brand-700' : 'text-ink-400'
                  )}
                >
                  {streamingId === id && (
                    <span
                      aria-label="正在生成"
                      className={chainClassNames(
                        'size-1.5 rounded-full animate-pulse',
                        active ? 'bg-brand-500' : 'bg-ink-400'
                      )}
                    />
                  )}
                  {time}
                </span>
              )}
            </button>
          </Tooltip>
        )
      })}
    </div>
  )
}
