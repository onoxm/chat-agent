import type { ModelOption, ProviderInfo } from '@types'

interface ModelDisplayInfo {
  apiKey?: string
  url?: string
  providerName?: string
}

// 有供应商名称时优先展示名称；未配置 apiKey 视为本地 Ollama
export const getModelProvider = (model: ModelDisplayInfo) => {
  const name = model.providerName?.trim()

  if (name) return name

  if (!model.apiKey) return '本地 Ollama'

  try {
    return new URL(model.url ?? '').host
  } catch {
    return 'OpenAI 兼容接口'
  }
}

// 取模型名首段的前两个字符作为头像占位，例如 deepseek-r1 → DE
export const getModelBadge = (label: string) => {
  const [head = ''] = label.split(/[^a-zA-Z0-9]+/)

  return (head || label || 'AI').slice(0, 2).toUpperCase()
}

/** 把供应商列表摊平成聊天可选的模型列表，未命名模型不参与选择 */
export const flattenProviders = (providers: ProviderInfo[]): ModelOption[] =>
  providers.flatMap(provider =>
    provider.models
      .filter(model => Boolean(model.label))
      .map(model => ({
        label: model.label,
        url: provider.url,
        apiKey: provider.apiKey,
        providerId: provider.id,
        modelId: model.id,
        providerName: provider.name
      }))
  )

interface ModelIdentity {
  providerId?: string
  modelId?: string
}

// 默认模型与聊天选择都按「供应商 + 模型」的稳定 id 定位
export const isSameModel = (a: ModelIdentity, b: ModelIdentity) =>
  Boolean(a.providerId && a.modelId) &&
  a.providerId === b.providerId &&
  a.modelId === b.modelId
