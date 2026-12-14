import { CaretDownIcon, CheckIcon } from '@phosphor-icons/react'
import type { ModelOption } from '@types'
import { chainClassNames, OnoSelect } from 'ono-react-element'
import { useMemo } from 'react'
import { getModelBadge, getModelProvider, isSameModel } from './modelDisplay'

interface ProviderSelectProps {
  providers: ModelOption[]
  model: ModelOption
  disabled?: boolean
  onChange: (model: ModelOption) => void
}

export const ProviderSelect = ({
  providers,
  model,
  disabled = false,
  onChange
}: ProviderSelectProps) => {
  const options = useMemo(
    () => providers.map(item => ({ label: item.label, value: item })),
    [providers]
  )

  return (
    <OnoSelect
      options={options}
      value={model}
      compare={(a, b) => isSameModel(a, b)}
      disabled={disabled}
      isShowArrow={false}
      placement="top-start"
      dropdownWidth={272}
      classNames={{
        select: 'model-select-trigger',
        panel: 'model-select-panel'
      }}
      trigger={({ open }) => (
        <div
          className={chainClassNames(
            'flex h-7 items-center gap-1.5 rounded-2 border px-2 text-[11px] font-500 text-ink-700 transition-colors',
            disabled ? 'opacity-60' : '',
            open
              ? 'border-line-300 bg-surface-base'
              : 'border-line-200 bg-surface-subtle'
          )}
        >
          <span className="max-w-35 truncate">{model.label}</span>
          <CaretDownIcon
            size={12}
            className={chainClassNames(
              'text-ink-400 transition-transform duration-150',
              open ? 'rotate-180' : ''
            )}
          />
        </div>
      )}
      onChange={onChange}
    >
      {(option, isSelected, isCursor) => (
        <div
          className={chainClassNames(
            'flex items-center gap-2.5 rounded-[9px] px-2 py-1.5 text-left transition-colors',
            isSelected ? 'bg-brand-soft' : isCursor ? 'bg-surface-subtle' : ''
          )}
        >
          <span
            className={chainClassNames(
              'flex size-6.5 shrink-0 items-center justify-center rounded-2 border text-[9.5px] font-600 tracking-wide',
              isSelected
                ? 'border-brand-200 bg-brand-soft text-brand-700'
                : 'border-line-200 bg-surface-subtle text-ink-500'
            )}
          >
            {getModelBadge(option.value.label)}
          </span>

          <span className="flex min-w-0 flex-1 flex-col gap-0.5">
            <span className="truncate text-[12px] font-500 text-ink-900">
              {option.value.label}
            </span>
            <span className="truncate text-[10.5px] text-ink-400">
              {getModelProvider(option.value)}
            </span>
          </span>

          {isSelected && (
            <CheckIcon size={14} className="shrink-0 text-brand-solid" />
          )}
        </div>
      )}
    </OnoSelect>
  )
}
