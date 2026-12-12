import { chainClassNames } from 'ono-react-element'
import type { InputHTMLAttributes } from 'react'

type InputSize = 'sm' | 'md'

const sizeClass: Record<InputSize, string> = {
  sm: 'h-7 w-44 rounded-[7px] px-2 text-[11px]',
  md: 'h-8.5 w-full rounded-[9px] px-2.5 text-[12.5px]'
}

interface InputProps extends Omit<
  InputHTMLAttributes<HTMLInputElement>,
  'size'
> {
  size?: InputSize
}

export const Input = ({ size = 'sm', className, ...props }: InputProps) => {
  return (
    <input
      className={chainClassNames(
        'shrink-0 border border-line-200 bg-surface-base text-ink-900 outline-none transition placeholder:text-ink-400 focus:border-brand-500/65 focus:shadow-[0_0_0_3px_var(--color-brand-softer)] disabled:opacity-60',
        sizeClass[size],
        className
      )}
      {...props}
    />
  )
}
