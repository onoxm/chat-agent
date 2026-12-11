import { Button } from '@/components'
import { DownloadSimpleIcon, ExportIcon, PlusIcon } from '@phosphor-icons/react'
import { chainClassNames } from 'ono-react-element'
import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'

interface SettingsPageLayoutProps {
  title: string
  subtitle: string
  onImport?: () => void
  onExport?: () => void
  onAdd?: () => void
  children: React.ReactNode
  size?: 'small' | 'large'
}

export const SettingsPageLayout = ({
  title,
  subtitle,
  onImport,
  onExport,
  onAdd,
  children,
  size = 'small'
}: SettingsPageLayoutProps) => {
  const { t } = useTranslation()

  const btnList = useMemo(() => {
    const list = [
      {
        title: 'import',
        label: t('settingsPage.importButton'),
        icon: DownloadSimpleIcon,
        onClick: onImport
      },
      {
        title: 'export',
        label: t('settingsPage.exportButton'),
        icon: ExportIcon,
        onClick: onExport
      }
    ]

    if (onAdd) {
      list.push({
        title: 'add',
        label: t('settingsPage.addButton'),
        icon: PlusIcon,
        onClick: onAdd
      })
    }

    return list
  }, [onAdd])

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

        {onImport && onExport && (
          <div className="flex shrink-0 items-center gap-2">
            {btnList.map(({ title, label, icon, onClick }) => (
              <Button
                key={title}
                icon={icon}
                variant={title === 'add' ? 'primary' : 'default'}
                onClick={onClick}
              >
                {label}
              </Button>
            ))}
          </div>
        )}
      </header>

      {children}
    </div>
  )
}
