import { CheckIcon, TrashIcon } from '@phosphor-icons/react'
import type { ModelInfo } from '@types'
import { chainClassNames, toast } from 'ono-react-element'
import { useState } from 'react'
import { Input } from './Input'
import { getModelBadge, getModelProvider } from './modelDisplay'
import { Tooltip } from './Tooltip'

interface ProviderCardProps {
  label: string
  url: string
  apiKey: string
  isDefault: boolean
  updateModel: (modelInfo: Partial<ModelInfo>) => void
  onSetDefault: () => void
  deleteModel: () => void
}

export const ProviderCard = ({
  label,
  url,
  apiKey,
  isDefault,
  updateModel,
  onSetDefault,
  deleteModel
}: ProviderCardProps) => {
  // Key 只写不读：输入框永远为空，只有用户新输入的内容才会提交给主进程加密
  const [innerApiKey, setInnerApiKey] = useState('')
  const [saving, setSaving] = useState(false)

  const commitApiKey = async () => {
    const next = innerApiKey.trim()

    // 留空表示保持原值，避免编辑其它字段时误清空
    if (!next || saving) return

    setSaving(true)

    try {
      const encrypted = await window.api.encryptKey(next)

      updateModel({ apiKey: encrypted })
      setInnerApiKey('')
      toast.success('API Key 已更新')
    } catch {
      toast.error('API Key 保存失败，请重试')
    } finally {
      setSaving(false)
    }
  }

  const clearApiKey = () => {
    updateModel({ apiKey: '' })
    setInnerApiKey('')
    toast.success('已清除 API Key')
  }

  return (
    <article className="rounded-[13px] border border-line-200 bg-surface-base p-3.5 shadow-[0_1px_2px_rgba(23,26,33,0.04)] transition-colors hover:border-line-300">
      <div className="flex items-center gap-2.5">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-[9px] border border-line-200 bg-surface-subtle text-[10px] font-600 tracking-[0.02em] text-ink-500">
          {getModelBadge(label)}
        </span>

        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="truncate text-[12.5px] font-600 text-ink-900">
            {label || '未命名模型'}
          </span>
          <span className="truncate text-[10.5px] text-ink-400">
            {getModelProvider({ label, url, apiKey })}
          </span>
        </div>

        <button
          type="button"
          disabled={isDefault || !label}
          className={chainClassNames(
            'flex h-7 shrink-0 items-center gap-1 rounded-[7px] px-2 text-[10.5px] font-500 transition-colors',
            isDefault
              ? 'bg-brand-soft text-brand-700'
              : 'border border-line-200 text-ink-500 hover:border-brand-500/50 hover:text-brand-700 disabled:cursor-not-allowed disabled:opacity-50'
          )}
          onClick={onSetDefault}
        >
          {isDefault ? (
            <>
              <CheckIcon size={12} />
              默认
            </>
          ) : (
            '设为默认'
          )}
        </button>

        <Tooltip content="删除模型">
          <button
            type="button"
            className="flex size-7 shrink-0 items-center justify-center rounded-[7px] text-ink-400 transition-colors hover:bg-danger-600/10 hover:text-danger-600"
            onClick={deleteModel}
          >
            <TrashIcon size={15} />
          </button>
        </Tooltip>
      </div>

      <div className="mt-3.5 flex flex-col gap-2.5">
        <label className="flex flex-col gap-1.5">
          <span className="text-[11px] font-500 text-ink-500">模型名称</span>
          <Input
            size="md"
            value={label}
            placeholder="例如 deepseek-r1"
            spellCheck={false}
            onChange={event => updateModel({ label: event.target.value })}
          />
          <span className="text-[10px] leading-[1.5] text-ink-400">
            需与服务商要求的模型名一致，例如 deepseek-r1
          </span>
        </label>

        <label className="flex flex-col gap-1.5">
          <span className="text-[11px] font-500 text-ink-500">服务地址</span>
          <Input
            size="md"
            value={url}
            placeholder="http://127.0.0.1:11434 或 https://api.openai.com/v1"
            spellCheck={false}
            onChange={event => updateModel({ url: event.target.value })}
          />
          <span className="text-[10px] leading-[1.5] text-ink-400">
            留空时连接本机 Ollama，填写后按 OpenAI 兼容接口请求
          </span>
        </label>

        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-500 text-ink-500">API Key</span>

            <div className="flex items-center gap-2">
              <span
                className={chainClassNames(
                  'text-[10px]',
                  apiKey ? 'text-success-600' : 'text-ink-400'
                )}
              >
                {apiKey ? '已配置' : '未配置'}
              </span>

              {apiKey && (
                <button
                  type="button"
                  className="text-[10px] text-ink-400 transition-colors hover:text-danger-600"
                  onClick={clearApiKey}
                >
                  清除
                </button>
              )}
            </div>
          </div>

          <Input
            size="md"
            type="password"
            value={innerApiKey}
            placeholder={
              apiKey ? '已配置，留空表示不修改' : '留空则使用本地 Ollama'
            }
            spellCheck={false}
            disabled={saving}
            onChange={event => setInnerApiKey(event.target.value)}
            onBlur={commitApiKey}
            onKeyDown={event => {
              if (event.key === 'Enter') event.currentTarget.blur()
            }}
          />
          <span className="text-[10px] leading-[1.5] text-ink-400">
            出于安全考虑不回显已有 Key；Key
            由系统密钥服务加密，仅主进程解密使用。
          </span>
        </div>
      </div>
    </article>
  )
}
