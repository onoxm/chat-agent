import { ModelCard } from '@/components'
import { isSameModel } from '@/components/modelDisplay'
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
import { useEffect, useRef } from 'react'

const buttonClass =
  'flex h-8 items-center gap-1.5 px-2.5 rounded-[9px] border border-line-200 bg-surface-base text-[12px] font-500 text-ink-700 cursor-pointer transition-colors hover:border-line-300 hover:bg-surface-subtle'

const primaryButtonClass =
  'flex h-8 items-center gap-1.5 px-3 rounded-[9px] bg-brand-solid text-on-brand text-[12px] font-600 cursor-pointer shadow-sendButton transition-colors hover:bg-brand-solid-hover'

export default () => {
  const { modelList, encryptionPassphrase, defaultModel } = useStore([
    'modelList',
    'encryptionPassphrase',
    'defaultModel'
  ])

  const broadcastTimer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const pendingDefault = useRef<ModelInfo | null>(null)

  useEffect(() => () => clearTimeout(broadcastTimer.current), [])

  // 输入类修改做防抖，避免每个按键都向主窗口广播一次
  const sendModelList = (list: ModelInfo[], immediate = false) => {
    clearTimeout(broadcastTimer.current)

    if (immediate) {
      window.api.sendState('main', 'modelList', list)
      return
    }

    broadcastTimer.current = setTimeout(() => {
      window.api.sendState('main', 'modelList', list)

      // 默认模型随输入一起改动时，合并到同一次广播里
      if (pendingDefault.current) {
        window.api.sendState('main', 'defaultModel', pendingDefault.current)
        pendingDefault.current = null
      }
    }, 300)
  }

  const setDefaultModel = (model: ModelInfo) => {
    if (!model.label) return

    useStore.setState({ defaultModel: model })
    window.api.sendState('main', 'defaultModel', model)
    toast.success('已设为默认模型')
  }

  const updateModel = (modelInfo: Partial<ModelInfo>, index: number) => {
    const prev = modelList[index]
    const merged = { ...prev, ...modelInfo }

    const newModelList = [...modelList]
    newModelList[index] = merged

    useStore.setState({ modelList: newModelList })

    // 修改的正是默认模型时，让默认配置跟随更新
    if (isSameModel(prev, defaultModel)) {
      useStore.setState({ defaultModel: merged })
      pendingDefault.current = merged
    }

    sendModelList(newModelList)
  }

  const deleteModel = (index: number) => {
    const removed = modelList[index]
    const newModelList = modelList.filter((_, i) => i !== index)

    useStore.setState({ modelList: newModelList })
    sendModelList(newModelList, true)

    // 删除的正是默认模型时清空默认配置
    if (isSameModel(removed, defaultModel)) {
      const emptyModel = { label: '', url: '', apiKey: '' }

      useStore.setState({ defaultModel: emptyModel })
      window.api.sendState('main', 'defaultModel', emptyModel)
    }
  }

  const addModel = () => {
    const lastModel = modelList[modelList.length - 1]

    // 本地 Ollama 不需要 URL 与 API Key，只要求模型名已填写
    if (lastModel && !lastModel.label)
      return toast.warning('请先填写上一个模型的名称')

    const newModelList = [...modelList, { label: '', url: '', apiKey: '' }]

    useStore.setState({ modelList: newModelList })
    sendModelList(newModelList, true)
  }

  const importModels = async () => {
    try {
      const imported = await window.api.importConfig()

      if (!imported) return

      useStore.setState({ modelList: imported })
      sendModelList(imported, true)

      // 尚未设置默认模型时，导入后默认使用第一个
      if (!defaultModel.label && imported.length) {
        useStore.setState({ defaultModel: imported[0] })
        window.api.sendState('main', 'defaultModel', imported[0])
      }

      toast.success('导入成功')
    } catch {
      toast.error('导入失败：配置文件格式不正确')
    }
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
          {modelList.map((model, i) => (
            <ModelCard
              key={i}
              label={model.label}
              url={model.url}
              apiKey={model.apiKey}
              password={encryptionPassphrase}
              isDefault={isSameModel(model, defaultModel)}
              updateModel={modelInfo => updateModel(modelInfo, i)}
              onSetDefault={() => setDefaultModel(model)}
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
