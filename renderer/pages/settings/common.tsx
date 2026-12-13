import { Button, Input, SliderList, Tag } from '@/components'
import { getModePrompt, PROMPT_MODES } from '@/constants/promptModes'
import { useStore } from '@/store'
import {
  CheckCircleIcon,
  DesktopIcon,
  DownloadSimpleIcon,
  HardDriveIcon,
  KeyIcon,
  MoonIcon,
  SunIcon,
  UploadSimpleIcon,
  XIcon,
  type Icon
} from '@phosphor-icons/react'
import { type InitialStateType, type PromptModeKey } from '@types'
import { Dialog, toast, type ThemeMode } from 'ono-react-element'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { CommonCard } from './CommonCard'
import { SettingsPageLayout } from './SettingsPageLayout'

const dialogStyle = {
  width: 380,
  maxWidth: 'calc(100vw - 48px)',
  padding: 0,
  borderRadius: 14,
  color: 'var(--color-ink-900)',
  background: 'var(--color-surface-base)',
  boxShadow:
    '0 32px 64px -24px rgba(15, 18, 24, 0.5), 0 0 0 1px rgba(15, 18, 24, 0.04)'
}

const languageOptions: { value: string; label: string }[] = [
  { value: 'zh', label: '中文' },
  { value: 'en', label: 'English' }
]

export default () => {
  const { i18n, t } = useTranslation()
  const { theme, language, promptModes } = useStore([
    'theme',
    'language',
    'promptModes'
  ])
  const [selectedMode, setSelectedMode] = useState<PromptModeKey>('general')

  const [backupMode, setBackupMode] = useState<'export' | 'import' | null>(null)
  const [backupPassword, setBackupPassword] = useState('')
  const [backupConfirm, setBackupConfirm] = useState('')
  const [backupBusy, setBackupBusy] = useState(false)

  const themeOptions: {
    value: ThemeMode
    label: string
    Icon: Icon
  }[] = [
    { value: 'light', label: t('settingsPage.light'), Icon: SunIcon },
    { value: 'dark', label: t('settingsPage.dark'), Icon: MoonIcon },
    { value: 'system', label: t('settingsPage.system'), Icon: DesktopIcon }
  ]

  const themeIndex = Math.max(
    0,
    themeOptions.findIndex(({ value }) => value === theme)
  )
  const languageIndex = Math.max(
    0,
    languageOptions.findIndex(({ value }) => value === language)
  )

  const changeTheme = (next: ThemeMode) => {
    if (next === theme) return

    useStore.setState({ theme: next })
    window.api.sendState('all', 'theme', next)
  }

  const changeLanguage = (next: string) => {
    if (next === language) return

    i18n.changeLanguage(next)
    useStore.setState({ language: next })
    window.api.sendState('all', 'language', next)
  }

  const broadcast = <K extends keyof InitialStateType>(
    type: K,
    data: InitialStateType[K]
  ) => window.api.sendState('all', type, data)

  const currentPrompt = getModePrompt(promptModes, selectedMode)

  const updateModePrompt = (value: string) =>
    useStore.setState({
      promptModes: { ...promptModes, [selectedMode]: value }
    })

  const openBackup = (mode: 'export' | 'import') => {
    setBackupPassword('')
    setBackupConfirm('')
    setBackupMode(mode)
  }

  const closeBackup = () => {
    if (backupBusy) return

    setBackupMode(null)
  }

  const broadcastList = {
    result: ['defaultModel', 'providers'] as const,
    settings: [
      'theme',
      'language',
      'asideShow',
      'asideWidth',
      'asideWidthScope',
      'alwaysOnTop',
      'promptModes'
    ] as const
  }

  const submitBackup = async () => {
    if (!backupMode) return

    if (backupPassword.length < 8) return toast.warning('备份密码至少 8 位')

    if (backupMode === 'export' && backupPassword !== backupConfirm)
      return toast.warning('两次输入的密码不一致')

    setBackupBusy(true)

    try {
      if (backupMode === 'export') {
        const filePath = await window.api.exportBackup(backupPassword)

        if (filePath) toast.success('加密备份已导出')
      } else {
        const result = await window.api.importBackup(backupPassword)

        if (result) {
          useStore.setState({
            ...result.settings,
            providers: result.providers,
            defaultModel: result.defaultModel
          })

          // 广播给其它窗口，让设置与模型立即生效
          const { settings } = result

          broadcastList.settings.forEach(b => {
            if (settings[b] !== undefined) broadcast(b, settings[b])
          })

          broadcastList.result.forEach(b => broadcast(b, result[b]))

          toast.success('备份恢复成功')
        }
      }

      setBackupMode(null)
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error)

      toast.error(message.split('Error: ').pop() || '备份操作失败')
    } finally {
      setBackupBusy(false)
    }
  }

  const appearanceList = [
    {
      title: '主题',
      subtitle: '跟随系统时自动匹配系统外观',
      value: (
        <SliderList
          list={themeOptions}
          currentIndex={themeIndex}
          onChange={value => changeTheme(value)}
        />
      )
    },
    {
      title: '语言',
      subtitle: '切换界面文案的显示语言',
      value: (
        <SliderList
          list={languageOptions}
          currentIndex={languageIndex}
          onChange={value => changeLanguage(value)}
        />
      )
    }
  ]

  const dataPrivacyList = [
    {
      icon: <HardDriveIcon size={14} />,
      title: '数据存储',
      subtitle: '会话与配置仅保存在本机',
      value: <Tag>本地</Tag>
    },
    {
      icon: <KeyIcon size={14} />,
      title: 'API Key',
      subtitle: '由系统密钥服务加密，仅主进程解密使用',
      value: <Tag>已加密</Tag>
    }
  ]

  const backupList = [
    {
      icon: <DownloadSimpleIcon size={14} />,
      title: '导出加密备份',
      subtitle: '包含通用设置与模型，敏感内容整体加密',
      value: (
        <Button onClick={() => openBackup('export')}>
          {t('settingsPage.exportButton')}
        </Button>
      )
    },
    {
      icon: <UploadSimpleIcon size={14} />,
      title: '导入加密备份',
      subtitle: '输入导出时设置的备份密码即可恢复',
      value: (
        <Button onClick={() => openBackup('import')}>
          {t('settingsPage.importButton')}
        </Button>
      )
    }
  ]

  return (
    <SettingsPageLayout
      title="常规设置"
      subtitle="调整界面外观与显示语言，所有修改会立即生效。"
    >
      <div className="flex flex-col gap-3">
        <CommonCard
          title="角色提示词"
          subtitle="选择角色后编辑它的提示词；新对话默认使用「通用」"
        >
          <div className="border-t border-line-200 px-4 py-3.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 text-[10.5px] text-ink-400">角色</span>

              {PROMPT_MODES.map(preset => (
                <Button
                  key={preset.key}
                  variant={selectedMode === preset.key ? 'primary' : 'default'}
                  className="h-7 px-2 text-[10.5px]"
                  onClick={() => setSelectedMode(preset.key)}
                >
                  {preset.label}
                </Button>
              ))}
            </div>

            <textarea
              rows={4}
              value={currentPrompt}
              placeholder="留空表示该角色不发送系统消息"
              className="mt-2.5 w-full resize-y rounded-[9px] border border-line-200 bg-surface-base px-2.5 py-2 text-[12px] leading-[1.6] text-ink-900 outline-none transition placeholder:text-ink-400 focus:border-brand-500/65 focus:shadow-[0_0_0_3px_var(--color-brand-softer)]"
              onChange={event => updateModePrompt(event.target.value)}
              onBlur={() =>
                window.api.sendState(
                  'all',
                  'promptModes',
                  useStore.getState().promptModes
                )
              }
            />

            <p className="mt-1.5 text-[10px] leading-[1.5] text-ink-400">
              每个角色的提示词独立保存；留空表示该角色不发送系统消息。
            </p>
          </div>
        </CommonCard>

        <CommonCard
          title="外观"
          subtitle="选择界面的明暗风格与显示语言"
          list={appearanceList}
        />

        <CommonCard
          title="数据与隐私"
          subtitle="了解本地数据与敏感信息的保存方式"
          list={dataPrivacyList}
          footer="对话内容仅在你发起请求时发送给所选的模型服务，不会经过任何中转服务器。"
        />

        <CommonCard
          title="备份与恢复"
          subtitle="换机迁移时恢复模型与通用设置"
          list={backupList}
          footer="备份密码不会保存在本机；忘记密码将无法恢复该备份。"
        />
      </div>

      <p className="mt-4 flex items-center justify-center gap-1.5 text-[10.5px] text-ink-400">
        <CheckCircleIcon size={13} className="shrink-0 text-success-600" />
        设置会自动保存，无需手动确认
      </p>

      {backupMode && (
        <Dialog
          dialogClose={closeBackup}
          maskColor="rgba(15, 18, 24, 0.34)"
          className="overflow-hidden"
          style={dialogStyle}
        >
          <div className="flex items-start justify-between gap-3 border-b border-line-200 px-4 pt-3.5 pb-3">
            <div>
              <h2 className="text-[13px] font-600 text-ink-900">
                {backupMode === 'export' ? '导出加密备份' : '导入加密备份'}
              </h2>
              <p className="mt-0.75 text-[10.5px] leading-[1.6] text-ink-400">
                {backupMode === 'export'
                  ? '备份包含通用设置与模型，敏感内容用备份密码整体加密'
                  : '恢复会覆盖本机的通用设置与模型，请确认后继续'}
              </p>
            </div>

            <button
              type="button"
              title="关闭"
              aria-label="关闭"
              className="flex size-7 shrink-0 items-center justify-center rounded-[7px] text-ink-400 transition-colors hover:bg-surface-subtle hover:text-ink-700"
              onClick={closeBackup}
            >
              <XIcon size={14} />
            </button>
          </div>

          <div className="flex flex-col gap-2.5 px-4 py-3.5">
            <Input
              type="password"
              value={backupPassword}
              placeholder="备份密码（至少 8 位）"
              spellCheck={false}
              autoFocus
              disabled={backupBusy}
              onChange={event => setBackupPassword(event.target.value)}
              onKeyDown={event => {
                if (event.key === 'Enter') submitBackup()
              }}
            />

            {backupMode === 'export' && (
              <Input
                type="password"
                value={backupConfirm}
                placeholder="再次输入备份密码"
                spellCheck={false}
                disabled={backupBusy}
                onChange={event => setBackupConfirm(event.target.value)}
                onKeyDown={event => {
                  if (event.key === 'Enter') submitBackup()
                }}
              />
            )}

            <p className="rounded-[9px] border border-line-200 bg-surface-subtle px-2.5 py-2.25 text-[10.5px] leading-[1.6] text-ink-500">
              备份密码仅用于加密本次导出的文件，不会写入本地配置。
            </p>
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-line-200 bg-surface-subtle px-4 py-3">
            <Button disabled={backupBusy} onClick={closeBackup}>
              取消
            </Button>
            <Button
              variant="primary"
              disabled={backupBusy}
              onClick={submitBackup}
            >
              {backupBusy
                ? '处理中…'
                : backupMode === 'export'
                  ? t('settingsPage.exportButton')
                  : t('settingsPage.importButton')}
            </Button>
          </div>
        </Dialog>
      )}
    </SettingsPageLayout>
  )
}
