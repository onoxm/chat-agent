import { Button } from '@/components'
import { PlusIcon } from '@phosphor-icons/react'
import { chainClassNames } from 'ono-react-element'
import { useTranslation } from 'react-i18next'

interface SettingsPageLayoutProps {
  title: string
  subtitle: string
  onAdd?: () => void
  children: React.ReactNode
  size?: 'small' | 'large'
}

export const SettingsPageLayout = ({
  title,
  subtitle,
  onAdd,
  children,
  size = 'small'
}: SettingsPageLayoutProps) => {
  const { t } = useTranslation()

  return (
    <div
      className={chainClassNames(
        'mx-auto w-full px-7.5 pt-6.5 pb-7.5',
        size === 'large' ? 'max-w-170' : 'max-w-155'
      )}
    >
      <header className="mb-4.5 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-[18px] leading-[1.35] font-600 tracking-[-0.01em] text-ink-900">
            {title}
          </h1>
          <p className="mt-1.5 text-[12px] leading-[1.7] text-ink-500">
            {subtitle}
          </p>
        </div>

        {onAdd && (
          <Button icon={PlusIcon} variant="primary" onClick={onAdd}>
            {t('settingsPage.addButton')}
          </Button>
        )}
      </header>

      {children}
    </div>
  )
}
