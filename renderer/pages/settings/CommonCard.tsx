import { ReactNode } from 'react'

interface CommonCardProps {
  title: string
  subtitle: string
  children: ReactNode
}

export const CommonCard = ({ title, subtitle, children }: CommonCardProps) => {
  return (
    <section className="overflow-hidden rounded-[13px] border border-line-200 bg-surface-base shadow-[0_1px_2px_rgba(23,26,33,0.04)]">
      <div className="px-4 py-3">
        <p className="text-[12.5px] font-600 text-ink-900">{title}</p>
        <p className="mt-0.75 text-[10.5px] text-ink-400">{subtitle}</p>
      </div>

      {children}
    </section>
  )
}
