import type { PromptMode } from '@/constants/promptModes'
import {
  CheckCircleIcon,
  CodeIcon,
  PencilSimpleIcon,
  SparkleIcon,
  TranslateIcon,
  type Icon
} from '@phosphor-icons/react'
import { chainClassNames } from 'ono-react-element'

const modeIcons: Record<string, Icon> = {
  general: SparkleIcon,
  code: CodeIcon,
  writing: PencilSimpleIcon,
  translate: TranslateIcon
}

interface NewConversationPanelProps {
  /** 当前生效的系统提示词，用于高亮对应的模式 */
  systemPrompt: string
  /** 已合并用户自定义提示词的模式列表 */
  modes: PromptMode[]
  onSelectMode: (prompt: string) => void
}

export const NewConversationPanel = ({
  systemPrompt,
  modes,
  onSelectMode
}: NewConversationPanelProps) => {
  return (
    <div className="flex flex-1 items-center justify-center overflow-y-auto px-6 py-5">
      <div className="w-full max-w-[640px] text-center">
        <h1 className="mt-[22px] text-[26px] font-600 leading-[1.3] tracking-[-0.02em] text-ink-900">
          今天想聊点什么？
        </h1>

        <p className="mt-2 text-[11.5px] text-ink-400">
          选择对话模式，会影响本次对话的回答方式
        </p>

        <div className="mx-auto mt-[22px] grid max-w-[600px] grid-cols-2 gap-2.5 text-left">
          {modes.map(({ key, label, desc, prompt }) => {
            const Icon = modeIcons[key]
            const active = systemPrompt === prompt

            return (
              <button
                key={key}
                type="button"
                onClick={() => onSelectMode(prompt)}
                className={chainClassNames(
                  'relative flex items-start gap-[11px] rounded-[12px] border px-[14px] py-[13px] transition-[border-color,background-color,box-shadow] duration-180',
                  active
                    ? 'border-brand-solid bg-brand-soft'
                    : 'border-line-200 bg-surface-base hover:border-brand-solid/45 hover:shadow-[0_10px_24px_-16px_rgba(23,26,33,0.4)]'
                )}
              >
                <span
                  className={chainClassNames(
                    'grid size-8 flex-none place-items-center rounded-[9px]',
                    active
                      ? 'bg-brand-solid text-on-brand'
                      : 'bg-brand-soft text-brand-solid'
                  )}
                >
                  <Icon size={16} />
                </span>

                <span className="flex min-w-0 flex-col gap-[3px]">
                  <span
                    className={chainClassNames(
                      'text-[12.5px] font-600',
                      active ? 'text-brand-700' : 'text-ink-900'
                    )}
                  >
                    {label}
                  </span>
                  <span className="text-[11px] leading-[1.6] text-ink-400">
                    {desc}
                  </span>
                </span>

                {active && (
                  <CheckCircleIcon
                    size={15}
                    className="absolute top-[11px] right-[11px] text-brand-solid"
                  />
                )}
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}
