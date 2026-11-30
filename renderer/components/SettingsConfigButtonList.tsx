import { DownloadSimpleIcon, ExportIcon } from '@phosphor-icons/react'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'

interface SettingsConfigButtonListProps {
  children?: ReactElement
  onImport: () => void
  onExport: () => void
}

export const SettingsConfigButtonList = ({
  children,
  onImport,
  onExport
}: SettingsConfigButtonListProps) => {
  const { t } = useTranslation()

  const btnList = [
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

  return (
    <div className="flex shrink-0 items-center gap-2">
      {btnList.map(({ title, label, icon: Icon, onClick }) => (
        <button
          key={title}
          className="flex h-8 items-center gap-1.5 px-2.5 rounded-[9px] border border-line-200 bg-surface-base text-[12px] font-500 text-ink-700 cursor-pointer transition-colors hover:border-line-300 hover:bg-surface-subtle"
          onClick={onClick}
        >
          <Icon size={15} />
          {label}
        </button>
      ))}

      {children}
    </div>
  )
}
