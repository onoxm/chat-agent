import { AsidePanel, ConversationGroup } from '@/components'
import { useStore } from '@/store'
import type { ConversationRecord } from '@types'
import { MagnifyingGlassIcon, PlusIcon } from '@phosphor-icons/react'
import { chainClassNames, useKeyPress } from 'ono-react-element'
import { useEffect, useRef, useState } from 'react'
import { Outlet, useMatch, useNavigate } from 'react-router'
import { useTranslation } from 'react-i18next'

interface ConversationItem {
  id: string
  title: string
  time?: string
}

const startOfDay = (time: number) => {
  const date = new Date(time)
  date.setHours(0, 0, 0, 0)
  return date.getTime()
}

const formatConversationTime = (time: number, today: number) => {
  // 只有今天显示时间，更早的分组本身已表达日期
  if (time < today) return undefined

  const date = new Date(time)
  const pad = (value: number) => String(value).padStart(2, '0')

  return `${pad(date.getHours())}:${pad(date.getMinutes())}`
}

const groupConversations = (items: ConversationRecord[]) => {
  const today = startOfDay(Date.now())
  const yesterday = today - 24 * 60 * 60 * 1000

  const groups: { title: string; conversations: ConversationItem[] }[] = [
    { title: '今天', conversations: [] },
    { title: '昨天', conversations: [] },
    { title: '更早', conversations: [] }
  ]

  for (const item of items) {
    const conversation: ConversationItem = {
      id: item.id,
      title: item.title,
      time: formatConversationTime(item.updatedAt, today)
    }

    if (item.updatedAt >= today) groups[0].conversations.push(conversation)
    else if (item.updatedAt >= yesterday)
      groups[1].conversations.push(conversation)
    else groups[2].conversations.push(conversation)
  }

  return groups.filter(group => group.conversations.length > 0)
}

export default () => {
  const match = useMatch('/chat/:conversationId')
  const navigate = useNavigate()
  const { t } = useTranslation()
  const { asideShow, asideWidth, streamingConversationId } = useStore([
    'asideWidth',
    'asideShow',
    'streamingConversationId'
  ])

  const [search, setSearch] = useState('')
  const [conversations, setConversations] = useState<ConversationRecord[]>([])

  const searchRef = useRef<HTMLInputElement>(null)

  useKeyPress('commandorcontrol+n', event => {
    event.preventDefault()
    navigate('/chat/new')
  })

  useKeyPress('commandorcontrol+k', event => {
    event.preventDefault()
    searchRef.current?.focus()
  })

  // 会话列表来自数据库，消息写入后会通过 conversations-changed 事件通知刷新
  useEffect(() => {
    let cancelled = false

    const load = async () => {
      const rows = await window.api.listConversations()

      if (!cancelled) setConversations(rows)
    }

    load()
    window.addEventListener('conversations-changed', load)
    // 设置窗口可能清空或改动了对话数据，回到聊天窗口时重新拉取
    window.addEventListener('focus', load)

    return () => {
      cancelled = true
      window.removeEventListener('conversations-changed', load)
      window.removeEventListener('focus', load)
    }
  }, [])

  const keyword = search.trim().toLowerCase()
  const groups = groupConversations(
    conversations.filter(({ title }) => title.toLowerCase().includes(keyword))
  )

  return (
    <>
      <AsidePanel>
        {resizing => (
          <div
            className={chainClassNames(
              'h-full p-2.5 pt-3 absolute left-0 top-0',
              resizing ? '' : 'transition-transform duration-300'
            )}
            style={{
              width: asideWidth,
              transform: `translateX(${asideShow ? 0 : -asideWidth}px)`
            }}
          >
            <button
              type="button"
              onClick={() => navigate('/chat/new')}
              className="mb-2 flex h-[38px] w-full items-center gap-2 rounded-[10px] bg-brand-solid px-2.5 text-[12.5px] font-600 text-on-brand shadow-[0_8px_18px_-10px_var(--color-brand-solid)] transition-colors hover:bg-brand-solid-hover"
            >
              <PlusIcon size={16} className="shrink-0" />
              <span>{t('navBar.NewChat')}</span>

              <kbd className="ml-auto shrink-0 whitespace-nowrap rounded-[5px] bg-[rgba(255,255,255,0.18)] px-1.25 py-1 text-[10px] font-500 leading-none">
                Ctrl N
              </kbd>
            </button>

            <label className="mb-1 flex h-[34px] w-full items-center gap-1.75 rounded-[9px] border border-line-200 bg-surface-base px-2.25 text-ink-400 transition-colors focus-within:border-brand-solid focus-within:shadow-[0_0_0_3px_var(--color-brand-softer)]">
              <MagnifyingGlassIcon size={15} className="shrink-0" />
              <input
                ref={searchRef}
                type="text"
                value={search}
                onChange={event => setSearch(event.target.value)}
                className="min-w-0 flex-1 border-0 bg-transparent text-[12px] text-ink-900 outline-none placeholder:text-ink-400"
                placeholder={t('navBar.SearchChat')}
              />
              <kbd className="shrink-0 whitespace-nowrap rounded-[5px] bg-surface-subtle px-1.25 py-1 text-[10px] font-500 leading-none text-ink-400">
                Ctrl K
              </kbd>
            </label>

            <div className="w-full flex flex-col">
              {groups.length ? (
                groups.map(({ title, conversations: items }) => (
                  <ConversationGroup
                    key={title}
                    activeId={match?.params.conversationId}
                    streamingId={streamingConversationId}
                    groupTitle={title}
                    conversations={items}
                    onClick={id => navigate(`/chat/${id}`)}
                  />
                ))
              ) : (
                <p className="px-2 py-1.5 text-[11px] text-ink-400">
                  没有匹配的对话
                </p>
              )}
            </div>
          </div>
        )}
      </AsidePanel>

      <div className="flex flex-col flex-1 overflow-hidden bg-canvas">
        <Outlet />
      </div>
    </>
  )
}
