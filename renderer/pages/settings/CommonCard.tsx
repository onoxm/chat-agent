import { ShieldCheckIcon } from '@phosphor-icons/react'
import { chainClassNames } from 'ono-react-element'
import { ReactNode } from 'react'

type CommonCardItemTone = 'default' | 'danger'

interface CommonCardItemProps {
  title: string
  subtitle: string
  subtitleClassName?: string
  tone?: CommonCardItemTone
  value: ReactNode
}

interface CommonCardItemWithIconProps extends CommonCardItemProps {
  icon?: ReactNode
}

interface CommonCardProps {
  title: string
  subtitle: string
  list?: CommonCardItemWithIconProps[]
  children?: ReactNode
  footer?: string
}

const CommonCardItem = ({
  title,
  subtitle,
  subtitleClassName,
  tone = 'default',
  value
}: CommonCardItemProps) => {
  return (
    <div
      key={title}
      className="flex items-center justify-between gap-4 border-t border-line-200 px-4 py-3.5"
    >
      <div>
        <p
          className={chainClassNames(
            'text-[12.5px] font-500',
            tone === 'danger' ? 'text-danger-600' : 'text-ink-900'
          )}
        >
          {title}
        </p>
        <p
          className={chainClassNames(
            'mt-0.75 text-[10.5px] leading-[1.6] text-ink-400',
            subtitleClassName
          )}
        >
          {subtitle}
        </p>
      </div>

      {value}
    </div>
  )
}

const CommonCardItemWithIcon = ({
  icon,
  title,
  subtitle,
  subtitleClassName,
  tone = 'default',
  value
}: CommonCardItemWithIconProps) => {
  return (
    <div className="flex items-center justify-between gap-4 border-t border-line-200 px-4 py-3.5">
      <div className="flex min-w-0 items-center gap-2.5">
        <span
          className={chainClassNames(
            'flex size-6.5 shrink-0 items-center justify-center rounded-[7px]',
            tone === 'danger'
              ? 'bg-danger-600/10 text-danger-600'
              : 'bg-surface-subtle text-ink-500'
          )}
        >
          {icon}
        </span>

        <div className="min-w-0">
          <p
            className={chainClassNames(
              'text-[12.5px] font-500',
              tone === 'danger' ? 'text-danger-600' : 'text-ink-900'
            )}
          >
            {title}
          </p>
          <p
            className={chainClassNames(
              'mt-0.75 text-[10.5px] leading-[1.6] text-ink-400',
              subtitleClassName
            )}
          >
            {subtitle}
          </p>
        </div>
      </div>

      {value}
    </div>
  )
}

export const CommonCard = ({
  title,
  subtitle,
  list,
  children,
  footer
}: CommonCardProps) => {
  return (
    <section className="overflow-hidden rounded-[13px] border border-line-200 bg-surface-base shadow-[0_1px_2px_rgba(23,26,33,0.04)]">
      <div className="px-4 py-3">
        <p className="text-[12.5px] font-600 text-ink-900">{title}</p>
        <p className="mt-0.75 text-[10.5px] text-ink-400">{subtitle}</p>
      </div>

      {list?.map(item => {
        if (item.icon)
          return <CommonCardItemWithIcon key={item.title} {...item} />
        return <CommonCardItem key={item.title} {...item} />
      })}
      {children}

      {footer && (
        <div className="flex items-start gap-1.5 border-t border-line-200 px-4 py-2.75 text-[10.5px] leading-[1.6] text-ink-400">
          <ShieldCheckIcon
            size={13}
            className="mt-px shrink-0 text-brand-500"
          />
          <span>{footer}</span>
        </div>
      )}
    </section>
  )
}
