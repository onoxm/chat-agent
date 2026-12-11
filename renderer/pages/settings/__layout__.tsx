import {
  CpuIcon,
  DatabaseIcon,
  SlidersHorizontalIcon
} from '@phosphor-icons/react'
import { chainClassNames } from 'ono-react-element'
import { Link, Outlet, useLocation } from 'react-router'

const settingsPageList = [
  {
    title: '常规',
    subtitle: '主题、语言与本地数据',
    path: '/settings/common',
    Icon: SlidersHorizontalIcon
  },
  {
    title: '模型',
    subtitle: '对话使用的模型服务',
    path: '/settings/provider',
    Icon: CpuIcon
  },
  {
    title: '数据',
    subtitle: '对话存储、导入与备份',
    path: '/settings/data',
    Icon: DatabaseIcon
  }
]

export default () => {
  const { pathname } = useLocation()

  return (
    <>
      <aside
        aria-label="设置导航"
        className="w-58 shrink-0 min-h-0 flex flex-col bg-surface-panel border-r border-line-200"
      >
        <p className="mt-4 mx-4.5 mb-1.5 text-[10.5px] font-600 tracking-[0.06em] text-ink-400">
          偏好设置
        </p>

        <nav className="flex flex-col gap-.75 px-2.5">
          {settingsPageList.map(({ title, subtitle, path, Icon }) => {
            const active = pathname === path

            return (
              <Link
                key={path}
                to={path}
                className={chainClassNames(
                  'flex items-center gap-2.5 rounded-[9px] px-2.25 py-2 transition-colors',
                  active
                    ? 'bg-brand-soft text-brand-700 shadow-[inset_2px_0_0_var(--color-brand-500)]'
                    : 'text-ink-700 hover:bg-surface-subtle'
                )}
              >
                <span
                  className={chainClassNames(
                    'flex size-8 shrink-0 items-center justify-center rounded-[9px] transition-colors',
                    active
                      ? 'bg-brand-500/13 text-brand-500'
                      : 'bg-surface-subtle text-ink-500'
                  )}
                >
                  <Icon size={16} />
                </span>

                <span className="flex min-w-0 flex-col gap-0.5">
                  <span className="text-[12.5px] font-600">{title}</span>
                  <span className="truncate text-[10.5px] text-ink-400">
                    {subtitle}
                  </span>
                </span>
              </Link>
            )
          })}
        </nav>
      </aside>

      <main className="settings-main flex-1 min-w-0 overflow-y-auto scroll_vertical">
        <Outlet />
      </main>
    </>
  )
}
