import type { Icon } from '@phosphor-icons/react'
import {
  chainClassNames,
  SliderList as InnerSliderList
} from 'ono-react-element'

interface SliderListProps<T> {
  list: { label: string; value: T; Icon?: Icon }[]
  currentIndex: number
  onChange: (value: T) => void
}

export const SliderList = <T extends string>({
  list,
  currentIndex,
  onChange
}: SliderListProps<T>) => {
  return (
    <InnerSliderList
      list={list}
      currentIndex={currentIndex}
      className="shrink-0 gap-0.5 rounded-[10px] border border-line-200 bg-surface-subtle p-0.75"
      slider={Slider => (
        <Slider
          className="rounded-[7px] shadow-[0_1px_2px_rgba(23,26,33,0.18)]"
          style={{ background: 'var(--color-brand-soft)' }}
        />
      )}
    >
      {({ item: { value, label, Icon }, isActive }) => (
        <button
          key={value}
          type="button"
          className={chainClassNames(
            'flex h-6 items-center gap-1.25 px-2 text-[11px] font-500 transition-colors',
            isActive ? 'text-brand-700' : 'text-ink-500 hover:text-ink-900'
          )}
          onClick={() => onChange(value)}
        >
          {Icon && <Icon size={13} />}
          {label}
        </button>
      )}
    </InnerSliderList>
  )
}
