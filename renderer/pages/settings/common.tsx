import { SliderList } from '@/components'
import { useStore } from '@/store'
import {
  CheckCircleIcon,
  DesktopIcon,
  HardDriveIcon,
  KeyIcon,
  MoonIcon,
  ShieldCheckIcon,
  SunIcon,
  type Icon
} from '@phosphor-icons/react'
import { type ThemeMode } from 'ono-react-element'
import { useTranslation } from 'react-i18next'
import { CommonCard } from './CommonCard'

const themeOptions: {
  value: ThemeMode
  label: string
  Icon: Icon
}[] = [
  { value: 'light', label: '浅色', Icon: SunIcon },
  { value: 'dark', label: '深色', Icon: MoonIcon },
  { value: 'system', label: '跟随系统', Icon: DesktopIcon }
]

const languageOptions: { value: string; label: string }[] = [
  { value: 'zh', label: '中文' },
  { value: 'en', label: 'English' }
]

export default () => {
  const { i18n } = useTranslation()
  const { theme, language } = useStore(['theme', 'language'])

  const themeIndex = Math.max(
    0,
    themeOptions.findIndex(({ value }) => value === theme)
  )
  const languageIndex = Math.max(
    0,
    languageOptions.findIndex(({ value }) => value === language)
  )

  const changeTheme = (next: ThemeMode) => {
    if (next === theme) return

    useStore.setState({ theme: next })
    window.api.sendState('all', 'theme', next)
  }

  const changeLanguage = (next: string) => {
    if (next === language) return

    i18n.changeLanguage(next)
    useStore.setState({ language: next })
    window.api.sendState('all', 'language', next)
  }

  const appearanceList = [
    {
      title: '主题',
      subtitle: '跟随系统时自动匹配系统外观',
      value: (
        <SliderList
          list={themeOptions}
          currentIndex={themeIndex}
          onChange={value => changeTheme(value)}
        />
      )
    },
    {
      title: '语言',
      subtitle: '切换界面文案的显示语言',
      value: (
        <SliderList
          list={languageOptions}
          currentIndex={languageIndex}
          onChange={value => changeLanguage(value)}
        />
      )
    }
  ]

  return (
    <div className="mx-auto w-full max-w-155 px-7.5 pt-6.5 pb-7.5">
      <header className="mb-4.5">
        <h1 className="text-[18px] leading-[1.35] font-600 tracking-[-0.01em] text-ink-900">
          常规设置
        </h1>
        <p className="mt-1.5 text-[12px] leading-[1.7] text-ink-500">
          调整界面外观与显示语言，所有修改会立即生效。
        </p>
      </header>

      <div className="flex flex-col gap-3">
        <CommonCard title="外观" subtitle="选择界面的明暗风格与显示语言">
          {appearanceList.map(({ title, subtitle, value }) => (
            <div
              key={title}
              className="flex items-center justify-between gap-4 border-t border-line-200 px-4 py-3.5"
            >
              <div>
                <p className="text-[12.5px] font-500 text-ink-900">{title}</p>
                <p className="mt-0.75 text-[10.5px] leading-[1.6] text-ink-400">
                  {subtitle}
                </p>
              </div>

              {value}
            </div>
          ))}
        </CommonCard>

        <CommonCard title="数据与隐私" subtitle="选择界面的明暗风格与显示语言">
          <div className="flex items-center justify-between gap-4 px-4 py-3.5">
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="flex size-6.5 shrink-0 items-center justify-center rounded-[7px] bg-surface-subtle text-ink-500">
                <HardDriveIcon size={14} />
              </span>

              <div className="min-w-0">
                <p className="text-[12.5px] font-500 text-ink-900">数据存储</p>
                <p className="mt-0.75 text-[10.5px] leading-[1.6] text-ink-400">
                  会话与配置仅保存在本机
                </p>
              </div>
            </div>

            <span className="shrink-0 rounded-full border border-line-200 bg-surface-subtle px-2 py-0.75 text-[10px] font-500 text-ink-500">
              本地
            </span>
          </div>

          <div className="flex items-center justify-between gap-4 border-t border-line-200 px-4 py-3.5">
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="flex size-6.5 shrink-0 items-center justify-center rounded-[7px] bg-surface-subtle text-ink-500">
                <KeyIcon size={14} />
              </span>

              <div className="min-w-0">
                <p className="text-[12.5px] font-500 text-ink-900">API Key</p>
                <p className="mt-0.75 text-[10.5px] leading-[1.6] text-ink-400">
                  导出配置时以密文形式携带
                </p>
              </div>
            </div>

            <span className="shrink-0 rounded-full border border-line-200 bg-surface-subtle px-2 py-0.75 text-[10px] font-500 text-ink-500">
              已加密
            </span>
          </div>

          <div className="flex items-start gap-1.5 border-t border-line-200 px-4 py-2.75 text-[10.5px] leading-[1.6] text-ink-400">
            <ShieldCheckIcon
              size={13}
              className="mt-px shrink-0 text-brand-500"
            />
            <span>
              对话内容仅在你发起请求时发送给所选的模型服务，不会经过任何中转服务器。
            </span>
          </div>
        </CommonCard>
      </div>

      <p className="mt-4 flex items-center justify-center gap-1.5 text-[10.5px] text-ink-400">
        <CheckCircleIcon size={13} className="shrink-0 text-success-600" />
        设置会自动保存，无需手动确认
      </p>
    </div>
  )
}
