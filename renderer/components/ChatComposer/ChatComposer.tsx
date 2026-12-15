import { ArrowUpIcon, StopIcon } from '@phosphor-icons/react'
import { Verbosity } from '@types'
import { chainClassNames } from 'ono-react-element'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ProviderSelect } from '../ProviderSelect'
import { SliderList } from '../SliderList'
import { ChatComposerProps } from './types'

const VERBOSITY_OPTIONS: { value: Verbosity; label: string }[] = [
  { value: 'detailed', label: '详细' },
  { value: 'concise', label: '简洁' }
]

export const ChatComposer = ({
  isStreaming,
  providers,
  model,
  setModel,
  verbosity,
  onVerbosityChange,
  message,
  onMessageChange,
  onSend,
  onStop
}: ChatComposerProps) => {
  const { t } = useTranslation()

  const [focus, setFocus] = useState(false)

  return (
    <div
      className={chainClassNames(
        'w-180 rounded-[15px] border bg-surface-base p-3 pb-2.25',
        focus
          ? 'border-brand-solid/65 shadow-composer-focus'
          : 'border-line-300 shadow-composer'
      )}
    >
      <textarea
        className="w-full min-h-[55px] max-h-[132px] px-1 pt-[3px] pb-[7px] text-[13.5px] leading-[1.65] text-ink-900 placeholder:text-ink-400 bg-transparent outline-none field-sizing-content resize-none"
        placeholder={t('chatPage.placeholder')}
        spellCheck={false}
        value={message}
        onChange={e => onMessageChange(e.target.value)}
        onFocus={() => setFocus(true)}
        onBlur={() => setFocus(false)}
        onKeyDown={e => {
          if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
            e.preventDefault()
            onSend()
          }
        }}
      />

      <div className="flex justify-between items-center">
        <div className="flex items-center gap-1.5">
          <ProviderSelect
            model={model}
            providers={providers}
            disabled={isStreaming}
            onChange={setModel}
          />

          <SliderList
            list={VERBOSITY_OPTIONS}
            currentIndex={VERBOSITY_OPTIONS.findIndex(
              ({ value }) => value === verbosity
            )}
            onChange={onVerbosityChange}
          />
        </div>

        <div className="flex items-center gap-2.25">
          <p className="text-2.625 text-ink-400">Enter {t('chatPage.send')}</p>

          <button
            type="button"
            aria-label={isStreaming ? '停止生成' : '发送'}
            className="cursor-pointer p-2 bg-brand-solid text-white rounded-lg hover:bg-brand-solid-hover shadow-sendButton disabled:opacity-60 disabled:cursor-not-allowed active:transform-scale-96 transition-bg transition-transform duration-160"
            onClick={() => (isStreaming ? onStop() : onSend())}
            disabled={!isStreaming && !message}
          >
            {isStreaming ? (
              <StopIcon size={16} weight="fill" />
            ) : (
              <ArrowUpIcon size={16} />
            )}
          </button>
        </div>
      </div>
    </div>
  )
}
