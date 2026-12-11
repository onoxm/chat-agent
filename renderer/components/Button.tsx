import { type Icon } from '@phosphor-icons/react'
import { chainClassNames } from 'ono-react-element'
import { ButtonHTMLAttributes } from 'react'

type ButtonVariant = 'default' | 'primary' | 'danger'

const variantClass: Record<ButtonVariant, string> = {
  default:
    'border border-line-200 bg-surface-base text-ink-700 hover:border-line-300 hover:bg-surface-subtle',
  primary:
    'px-3 bg-brand-solid text-on-brand font-600 shadow-sendButton hover:bg-brand-solid-hover',
  danger:
    'border border-danger-600/28 bg-danger-600/8 text-danger-600 hover:border-danger-600/46 hover:bg-danger-600/14'
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  icon?: Icon
  variant?: ButtonVariant
}

export const Button = ({
  icon: IconComponent,
  variant = 'default',
  className,
  children,
  ...props
}: ButtonProps) => {
  return (
    <button
      type="button"
      className={chainClassNames(
        'flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-[9px] px-2.5 text-[12px] font-500 transition-colors disabled:cursor-not-allowed disabled:opacity-50',
        variantClass[variant],
        className
      )}
      {...props}
    >
      {IconComponent && <IconComponent size={15} />}
      {children}
    </button>
  )
}
