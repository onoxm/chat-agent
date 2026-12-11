import { chainClassNames } from 'ono-react-element'
import type { HTMLAttributes } from 'react'

type TagVariant = 'default' | 'success'

const variantClass: Record<TagVariant, string> = {
  default: 'border-line-200 bg-surface-subtle text-ink-500',
  success: 'border-success-600/26 bg-success-100 text-success-600'
}

interface TagProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: TagVariant
}

export const Tag = ({
  variant = 'default',
  className,
  children,
  ...props
}: TagProps) => {
  return (
    <span
      className={chainClassNames(
        'shrink-0 rounded-full border px-2 py-0.75 text-[10px] font-500',
        variantClass[variant],
        className
      )}
      {...props}
    >
      {children}
    </span>
  )
}
