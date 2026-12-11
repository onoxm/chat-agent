import { Button, SliderList, Tag } from '@/components'
import { useStore } from '@/store'
import {
  ClockIcon,
  DatabaseIcon,
  DownloadSimpleIcon,
  ExportIcon,
  FileIcon,
  FolderOpenIcon,
  PencilSimpleIcon,
  ShieldCheckIcon,
  TrashIcon,
  WarningIcon,
  XIcon
} from '@phosphor-icons/react'
import { Dialog, toast } from 'ono-react-element'
import { useState } from 'react'
import { CommonCard } from './CommonCard'
import { SettingsPageLayout } from './SettingsPageLayout'

// 预览数据：对话存储接入后替换为主进程返回的统计结果
const storagePreview = {
  sizeValue: '12.4',
  sizeUnit: 'MB',
  conversations: 128,
  messages: 3642,
  lastBackup: '2026-12-11 18:40',
  backupSize: '8.2 MB'
}

const importPreview = {
  fileName: 'chatagent-conversations-2026-12-11.json',
  fileMeta: '2.8 MB · 导出格式 v1',
  conversations: 12,
  messages: 348,
  conflicts: 2
}

type ConflictMode = 'skip' | 'new'

const conflictOptions: { label: string; value: ConflictMode }[] = [
  { label: '跳过（推荐）', value: 'skip' },
  { label: '作为新会话导入', value: 'new' }
]

const dialogStyle = {
  width: 420,
  maxWidth: 'calc(100vw - 48px)',
  padding: 0,
  borderRadius: 14,
  color: 'var(--color-ink-900)',
  background: 'var(--color-surface-base)',
  boxShadow:
    '0 32px 64px -24px rgba(15, 18, 24, 0.5), 0 0 0 1px rgba(15, 18, 24, 0.04)'
}

const noteClass =
  'flex items-start gap-1.5 rounded-[9px] border border-line-200 bg-surface-subtle px-2.5 py-2.25 text-[10.5px] leading-[1.6] text-ink-500'

const DialogHeader = ({
  title,
  description,
  onClose
}: {
  title: string
  description: string
  onClose: () => void
}) => {
  return (
    <div className="flex items-start justify-between gap-3 border-b border-line-200 px-4 pt-3.5 pb-3">
      <div>
        <h2 className="text-[13px] font-600 text-ink-900">{title}</h2>
        <p className="mt-0.75 text-[10.5px] leading-[1.6] text-ink-400">
          {description}
        </p>
      </div>

      <button
        type="button"
        title="关闭"
        aria-label="关闭"
        className="flex size-7 shrink-0 items-center justify-center rounded-[7px] text-ink-400 transition-colors hover:bg-surface-subtle hover:text-ink-700"
        onClick={onClose}
      >
        <XIcon size={14} />
      </button>
    </div>
  )
}

export default () => {
  const { conversationsDataPath } = useStore(['conversationsDataPath'])
  const [importOpen, setImportOpen] = useState(false)
  const [clearOpen, setClearOpen] = useState(false)
  const [conflictMode, setConflictMode] = useState<ConflictMode>('skip')

  const openConversationsDir = async () => {
    try {
      const error = await window.api.openDir(conversationsDataPath)

      if (error) toast.error(`打开目录失败：${error}`)
    } catch {
      toast.error('打开目录失败')
    }
  }

  const editConversationsDir = async () => {
    try {
      const dir = await window.api.selectDir(conversationsDataPath)

      if (!dir) return

      useStore.setState({ conversationsDataPath: dir })
      toast.success('对话数据目录已更新')
    } catch {
      toast.error('选择目录失败')
    }
  }

  const storageList = [
    {
      icon: <DatabaseIcon size={14} />,
      title: '对话数据库',
      subtitle: 'chat.db · SQLite · WAL 模式',
      value: <Tag>本地</Tag>
    },
    {
      icon: <ClockIcon size={14} />,
      title: '已用空间',
      subtitle: `${storagePreview.conversations} 个会话 · ${storagePreview.messages} 条消息`,
      value: (
        <span className="shrink-0 text-[12px] font-600 tabular-nums text-ink-700">
          {storagePreview.sizeValue}
          <em className="ml-0.5 text-[10px] font-500 not-italic text-ink-400">
            {storagePreview.sizeUnit}
          </em>
        </span>
      )
    },
    {
      icon: <FolderOpenIcon size={14} />,
      title: '存储位置',
      subtitle: conversationsDataPath || '桌面（默认）',
      subtitleClassName: conversationsDataPath
        ? 'truncate font-mono text-[10px]'
        : undefined,
      value: (
        <div className="flex shrink-0 items-center gap-1.5">
          <Button icon={FolderOpenIcon} onClick={openConversationsDir}>
            打开目录
          </Button>
          <Button icon={PencilSimpleIcon} onClick={editConversationsDir}>
            编辑目录
          </Button>
        </div>
      )
    }
  ]

  const transferList = [
    {
      icon: <ExportIcon size={14} />,
      title: '导出全部对话',
      subtitle: '生成 JSON 备份，包含全部会话与消息，可直接再次导入',
      value: <Button icon={ExportIcon}>导出</Button>
    },
    {
      icon: <DownloadSimpleIcon size={14} />,
      title: '导入对话备份',
      subtitle: '从备份文件恢复对话，已存在的会话按你选择的方式处理',
      value: (
        <Button icon={DownloadSimpleIcon} onClick={() => setImportOpen(true)}>
          导入
        </Button>
      )
    }
  ]

  const backupList = [
    {
      icon: <ShieldCheckIcon size={14} />,
      title: '自动备份',
      subtitle: '升级数据结构前自动创建快照，保留最近 5 份',
      value: <Tag variant="success">已开启</Tag>
    },
    {
      icon: <FileIcon size={14} />,
      title: '最近备份',
      subtitle: `${storagePreview.lastBackup} · ${storagePreview.backupSize}`,
      value: <Button icon={FolderOpenIcon}>打开备份目录</Button>
    },
    {
      icon: <TrashIcon size={14} />,
      title: '清空全部对话',
      subtitle: '删除本机所有会话与消息，操作前会自动备份',
      tone: 'danger' as const,
      value: (
        <Button
          icon={TrashIcon}
          variant="danger"
          onClick={() => setClearOpen(true)}
        >
          清空
        </Button>
      )
    }
  ]

  return (
    <SettingsPageLayout
      title="数据设置"
      subtitle="对话数据保存在本机，在这里导出备份、导入恢复或清理历史记录。"
    >
      <div className="flex flex-col gap-3">
        <CommonCard
          title="存储概览"
          subtitle="本机对话数据库的使用情况"
          list={storageList}
        >
          <div className="flex items-start gap-1.5 border-t border-line-200 px-4 py-2.75 text-[10.5px] leading-[1.6] text-ink-400">
            <ShieldCheckIcon
              size={13}
              className="mt-px shrink-0 text-brand-500"
            />
            <span>卸载应用不会自动删除该目录，重装后可继续使用原有对话。</span>
          </div>
        </CommonCard>

        <CommonCard
          title="导入与导出"
          subtitle="迁移或备份对话记录"
          list={transferList}
        >
          <div className="flex items-start gap-1.5 border-t border-line-200 px-4 py-2.75 text-[10.5px] leading-[1.6] text-ink-400">
            <ShieldCheckIcon
              size={13}
              className="mt-px shrink-0 text-brand-500"
            />
            <span>
              导出文件包含完整对话正文，请妥善保管；加密的 API Key
              不会写入对话备份。
            </span>
          </div>
        </CommonCard>

        <CommonCard
          title="备份与清理"
          subtitle="升级与清理时的自动保护"
          list={backupList}
        />
      </div>

      <p className="mt-4 flex items-center justify-center gap-1.5 text-[10.5px] text-ink-400">
        <ShieldCheckIcon size={13} className="shrink-0 text-brand-500" />
        所有导出与备份都只写入本机磁盘，不会上传到任何服务器。
      </p>

      {importOpen && (
        <Dialog
          dialogClose={() => setImportOpen(false)}
          maskColor="rgba(15, 18, 24, 0.34)"
          className="overflow-hidden"
          style={dialogStyle}
        >
          <DialogHeader
            title="导入对话备份"
            description="确认文件内容与重复会话的处理方式"
            onClose={() => setImportOpen(false)}
          />

          <div className="flex flex-col gap-3 px-4 py-3.5">
            <div className="flex items-center gap-2.5 rounded-[10px] border border-line-200 bg-surface-subtle px-3 py-2.5">
              <span className="flex size-7 shrink-0 items-center justify-center rounded-[8px] bg-surface-base text-brand-500">
                <FileIcon size={15} />
              </span>

              <span className="flex min-w-0 flex-col gap-0.5">
                <span className="truncate text-[12px] font-500 text-ink-900">
                  {importPreview.fileName}
                </span>
                <span className="text-[10px] text-ink-400">
                  {importPreview.fileMeta}
                </span>
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {[
                { value: importPreview.conversations, label: '个会话' },
                { value: importPreview.messages, label: '条消息' },
                { value: importPreview.conflicts, label: '个已存在' }
              ].map(({ value, label }) => (
                <div
                  key={label}
                  className="rounded-[10px] bg-surface-subtle px-2.5 py-2.25 text-center"
                >
                  <strong className="block text-[15px] font-600 tabular-nums text-ink-900">
                    {value}
                  </strong>
                  <span className="mt-0.5 block text-[10px] text-ink-400">
                    {label}
                  </span>
                </div>
              ))}
            </div>

            <div className="flex flex-col gap-1.5">
              <span className="text-[11px] font-500 text-ink-500">
                已存在的会话
              </span>

              <SliderList
                list={conflictOptions}
                currentIndex={conflictOptions.findIndex(
                  ({ value }) => value === conflictMode
                )}
                onChange={value => setConflictMode(value)}
              />
            </div>

            <p className={noteClass}>
              <WarningIcon size={13} className="mt-px shrink-0 text-ink-400" />
              <span>导入在单个事务内完成，中途失败不会写入任何数据。</span>
            </p>
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-line-200 bg-surface-subtle px-4 py-3">
            <Button onClick={() => setImportOpen(false)}>取消</Button>
            <Button variant="primary" onClick={() => setImportOpen(false)}>
              开始导入
            </Button>
          </div>
        </Dialog>
      )}

      {clearOpen && (
        <Dialog
          dialogClose={() => setClearOpen(false)}
          maskColor="rgba(15, 18, 24, 0.34)"
          className="overflow-hidden"
          style={dialogStyle}
        >
          <DialogHeader
            title="清空全部对话"
            description="此操作不可撤销"
            onClose={() => setClearOpen(false)}
          />

          <div className="flex flex-col gap-3 px-4 py-3.5">
            <p className={`${noteClass} border-danger-600/22 bg-danger-600/8`}>
              <WarningIcon
                size={13}
                className="mt-px shrink-0 text-danger-600"
              />
              <span>
                将删除本机全部 {storagePreview.conversations} 个会话与{' '}
                {storagePreview.messages} 条消息，删除后无法从应用内恢复。
              </span>
            </p>

            <p className={noteClass}>
              <ShieldCheckIcon
                size={13}
                className="mt-px shrink-0 text-ink-400"
              />
              <span>
                清空前会自动创建备份（{storagePreview.backupSize}
                ），可从备份目录恢复。
              </span>
            </p>
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-line-200 bg-surface-subtle px-4 py-3">
            <Button onClick={() => setClearOpen(false)}>取消</Button>
            <Button variant="danger" onClick={() => setClearOpen(false)}>
              确认清空
            </Button>
          </div>
        </Dialog>
      )}
    </SettingsPageLayout>
  )
}
