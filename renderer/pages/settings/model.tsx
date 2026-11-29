import { ModelCard } from '@/components'
import { useStore } from '@/store'
import {
  CpuIcon,
  DownloadSimpleIcon,
  ExportIcon,
  PlusIcon,
  ShieldCheckIcon
} from '@phosphor-icons/react'
import { ModelInfo } from '@types'
import { chainClassNames, toast } from 'ono-react-element'

const buttonClass =
  'flex h-8 items-center gap-1.5 px-2.5 rounded-[9px] border border-line-200 bg-surface-base text-[12px] font-500 text-ink-700 cursor-pointer transition-colors hover:border-line-300 hover:bg-surface-subtle'

const primaryButtonClass =
  'flex h-8 items-center gap-1.5 px-3 rounded-[9px] bg-brand-solid text-on-brand text-[12px] font-600 cursor-pointer shadow-sendButton transition-colors hover:bg-brand-solid-hover'

export default () => {
  const { modelList, encryptionPassphrase } = useStore([
    'modelList',
    'encryptionPassphrase'
  ])

  const updateModel = (modelInfo: Partial<ModelInfo>, index: number) => {
    const newModelList = [...modelList]
    newModelList[index] = { ...newModelList[index], ...modelInfo }

    useStore.setState({ modelList: newModelList })
    window.api.sendState('main', 'modelList', newModelList)
  }

  const deleteModel = (index: number) => {
    const newModelList = modelList.filter((_, i) => i !== index)

    useStore.setState({ modelList: newModelList })
    window.api.sendState('main', 'modelList', newModelList)

    if (!newModelList.length) window.api.sendState('main', 'defaultModel', {})
  }

  const addModel = () => {
    const lastModel = modelList[modelList.length - 1]

    // 本地 Ollama 不需要 URL 与 API Key，只要求模型名已填写
    if (lastModel && !lastModel.label)
      return toast.warning('请先填写上一个模型的名称')

    const newModelList = [...modelList, { label: '', url: '', apiKey: '' }]

    useStore.setState({ modelList: newModelList })
    window.api.sendState('main', 'modelList', newModelList)
  }

  const importModels = async () => {
    const imported = (await window.api.importConfig()) as unknown as
      | ModelInfo[]
      | null

    if (!imported) return

    useStore.setState({ modelList: imported })
    window.api.sendState('main', 'modelList', imported)
    toast.success('导入成功')
  }

  const exportModels = async () => {
    const filePath = await window.api.exportConfig('', modelList)

    if (filePath) toast.success('导出成功')
  }

  return (
    <div className="mx-auto w-full max-w-170 px-7.5 pt-6.5 pb-7.5">
      <header className="mb-4.5 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-[18px] leading-[1.35] font-600 tracking-[-0.01em] text-ink-900">
            模型设置
          </h1>
          <p className="mt-1.5 text-[12px] leading-[1.7] text-ink-500">
            配置对话使用的模型服务，支持本地 Ollama 与 OpenAI 兼容接口。
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button className={buttonClass} onClick={importModels}>
            <DownloadSimpleIcon size={15} />
            导入
          </button>

          <button className={buttonClass} onClick={exportModels}>
            <ExportIcon size={15} />
            导出
          </button>

          <button className={primaryButtonClass} onClick={addModel}>
            <PlusIcon size={15} />
            新增
          </button>
        </div>
      </header>

      {modelList.length === 0 ? (
        <div className="flex flex-col items-center rounded-[13px] border border-dashed border-line-300 bg-surface-base px-6 py-10 text-center">
          <span className="flex size-11 items-center justify-center rounded-[14px] bg-brand-soft text-brand-500">
            <CpuIcon size={20} />
          </span>

          <h2 className="mt-3 text-[13px] font-600 text-ink-900">
            还没有配置模型
          </h2>
          <p className="mt-1.5 max-w-75 text-[11px] leading-[1.7] text-ink-400">
            添加一个本地 Ollama 模型，或接入任意 OpenAI
            兼容的服务地址，即可开始对话。
          </p>

          <button
            className={chainClassNames(primaryButtonClass, 'mt-4')}
            onClick={addModel}
          >
            <PlusIcon size={15} />
            新增模型
          </button>
        </div>
      ) : (
        <div className="flex flex-col gap-2.5">
          {modelList.map(({ label, url, apiKey }, i) => (
            <ModelCard
              key={i}
              label={label}
              url={url}
              apiKey={apiKey}
              password={encryptionPassphrase}
              updateModel={model => updateModel(model, i)}
              deleteModel={() => deleteModel(i)}
            />
          ))}
        </div>
      )}

      <p className="mt-4 flex items-center gap-1.5 text-[10.5px] text-ink-400">
        <ShieldCheckIcon size={13} className="shrink-0 text-brand-500" />
        API Key 会在本机加密后保存，仅在发起对话时解密使用。
      </p>
    </div>
  )
}
