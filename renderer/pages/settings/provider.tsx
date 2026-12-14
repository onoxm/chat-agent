import { ProviderCard, toast } from '@/components'
import { useStore } from '@/store'
import { CpuIcon, PlusIcon, ShieldCheckIcon } from '@phosphor-icons/react'
import type { ProviderInfo, ProviderModel, ProviderModelRef } from '@types'
import { useEffect, useRef } from 'react'
import { SettingsPageLayout } from './SettingsPageLayout'

const EMPTY_DEFAULT: ProviderModelRef = { label: '', url: '' }

/** 默认模型只能指向仍存在的供应商 + 模型，否则清空 */
const resolveDefaultRef = (
  providers: ProviderInfo[],
  current: ProviderModelRef
): ProviderModelRef => {
  if (!current.providerId || !current.modelId) return EMPTY_DEFAULT

  const provider = providers.find(item => item.id === current.providerId)
  const model = provider?.models.find(item => item.id === current.modelId)

  if (!provider || !model?.label) return EMPTY_DEFAULT

  return {
    providerId: provider.id,
    modelId: model.id,
    label: model.label,
    url: provider.url
  }
}

const refEqual = (a: ProviderModelRef, b: ProviderModelRef) =>
  a.providerId === b.providerId &&
  a.modelId === b.modelId &&
  a.label === b.label &&
  a.url === b.url

export default () => {
  const { providers, defaultProvider } = useStore([
    'providers',
    'defaultProvider'
  ])

  const broadcastTimer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const pendingDefault = useRef<ProviderModelRef | null>(null)

  useEffect(() => () => clearTimeout(broadcastTimer.current), [])

  // 输入类修改做防抖，避免每个按键都向主窗口广播一次
  const sendProviders = (
    list: ProviderInfo[],
    immediate: boolean,
    nextDefault: ProviderModelRef
  ) => {
    clearTimeout(broadcastTimer.current)

    const defaultChanged = !refEqual(nextDefault, defaultProvider)

    if (immediate) {
      window.api.sendState('main', 'providers', list)

      if (defaultChanged) {
        window.api.sendState('main', 'defaultProvider', nextDefault)
        pendingDefault.current = null
      }

      return
    }

    if (defaultChanged) pendingDefault.current = nextDefault

    broadcastTimer.current = setTimeout(() => {
      window.api.sendState('main', 'providers', list)

      // 默认模型随输入一起改动时，合并到同一次广播里
      if (pendingDefault.current) {
        window.api.sendState('main', 'defaultProvider', pendingDefault.current)
        pendingDefault.current = null
      }
    }, 300)
  }

  const applyProviders = (nextProviders: ProviderInfo[], immediate = false) => {
    const nextDefault = resolveDefaultRef(nextProviders, defaultProvider)

    useStore.setState({ providers: nextProviders })

    if (!refEqual(nextDefault, defaultProvider))
      useStore.setState({ defaultProvider: nextDefault })

    sendProviders(nextProviders, immediate, nextDefault)
  }

  const setDefaultModel = (providerIndex: number, modelIndex: number) => {
    const provider = providers[providerIndex]
    const model = provider?.models[modelIndex]

    if (!provider || !model?.label) return

    const nextDefault: ProviderModelRef = {
      providerId: provider.id,
      modelId: model.id,
      label: model.label,
      url: provider.url
    }

    clearTimeout(broadcastTimer.current)
    pendingDefault.current = null

    useStore.setState({ defaultProvider: nextDefault })
    window.api.sendState('main', 'defaultProvider', nextDefault)
    toast.success('已设为默认模型')
  }

  const updateProvider = (index: number, patch: Partial<ProviderInfo>) => {
    applyProviders(
      providers.map((provider, i) =>
        i === index ? { ...provider, ...patch } : provider
      )
    )
  }

  const updateModel = (
    providerIndex: number,
    modelIndex: number,
    patch: Partial<ProviderModel>
  ) => {
    applyProviders(
      providers.map((provider, i) =>
        i === providerIndex
          ? {
              ...provider,
              models: provider.models.map((model, j) =>
                j === modelIndex ? { ...model, ...patch } : model
              )
            }
          : provider
      )
    )
  }

  const addProvider = () => {
    const lastProvider = providers[providers.length - 1]

    // 空白卡片叠加没有意义，先让用户填完上一个
    if (
      lastProvider &&
      !lastProvider.name &&
      !lastProvider.url &&
      !lastProvider.apiKey &&
      lastProvider.models.every(model => !model.label)
    )
      return toast.warning('请先填写上一个供应商')

    applyProviders(
      [
        ...providers,
        {
          id: crypto.randomUUID(),
          name: '',
          url: '',
          apiKey: '',
          models: [{ id: crypto.randomUUID(), label: '' }]
        }
      ],
      true
    )
  }

  const deleteProvider = (index: number) => {
    applyProviders(
      providers.filter((_, i) => i !== index),
      true
    )
  }

  const addModel = (providerIndex: number) => {
    const provider = providers[providerIndex]
    const lastModel = provider?.models[provider.models.length - 1]

    if (!provider) return

    // 本地 Ollama 不需要 URL 与 API Key，只要求模型名已填写
    if (lastModel && !lastModel.label)
      return toast.warning('请先填写上一个模型的名称')

    applyProviders(
      providers.map((item, i) =>
        i === providerIndex
          ? {
              ...item,
              models: [...item.models, { id: crypto.randomUUID(), label: '' }]
            }
          : item
      ),
      true
    )
  }

  const deleteModel = (providerIndex: number, modelIndex: number) => {
    applyProviders(
      providers.map((provider, i) => {
        if (i !== providerIndex) return provider

        const models = provider.models.filter((_, j) => j !== modelIndex)

        // 每个供应商至少保留一行模型输入
        return {
          ...provider,
          models: models.length
            ? models
            : [{ id: crypto.randomUUID(), label: '' }]
        }
      }),
      true
    )
  }

  return (
    <SettingsPageLayout
      title="模型设置"
      subtitle="按供应商配置服务地址与 API Key，同一供应商下可添加多个模型。"
      onAdd={addProvider}
    >
      {providers.length === 0 ? (
        <div className="flex flex-col items-center rounded-[13px] border border-dashed border-line-300 bg-surface-base px-6 py-10 text-center">
          <span className="flex size-11 items-center justify-center rounded-[14px] bg-brand-soft text-brand-500">
            <CpuIcon size={20} />
          </span>

          <h2 className="mt-3 text-[13px] font-600 text-ink-900">
            还没有配置供应商
          </h2>
          <p className="mt-1.5 max-w-75 text-[11px] leading-[1.7] text-ink-400">
            添加一个本地 Ollama 供应商，或接入任意 OpenAI
            兼容的服务地址，再为它添加多个模型即可开始对话。
          </p>

          <button
            className="mt-4 flex h-8 cursor-pointer items-center gap-1.5 rounded-[9px] bg-brand-solid px-3 text-[12px] font-600 text-on-brand shadow-sendButton transition-colors hover:bg-brand-solid-hover"
            onClick={addProvider}
          >
            <PlusIcon size={15} />
            新增供应商
          </button>
        </div>
      ) : (
        <div className="flex flex-col gap-2.5">
          {providers.map((provider, i) => (
            <ProviderCard
              key={provider.id ?? i}
              provider={provider}
              defaultProvider={defaultProvider}
              updateProvider={patch => updateProvider(i, patch)}
              updateModel={(modelIndex, patch) =>
                updateModel(i, modelIndex, patch)
              }
              onSetDefault={modelIndex => setDefaultModel(i, modelIndex)}
              addModel={() => addModel(i)}
              deleteModel={modelIndex => deleteModel(i, modelIndex)}
              deleteProvider={() => deleteProvider(i)}
            />
          ))}
        </div>
      )}

      <p className="mt-4 flex items-center gap-1.5 text-[10.5px] text-ink-400">
        <ShieldCheckIcon size={13} className="shrink-0 text-brand-500" />
        API Key 会在本机加密后保存，仅在发起对话时解密使用。
      </p>
    </SettingsPageLayout>
  )
}
