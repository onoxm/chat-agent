import type { ModelInfo } from '@types'

// 未配置 apiKey 时走本地 Ollama，配置了则按 OpenAI 兼容接口解析展示名
export const getModelProvider = (model: ModelInfo) => {
  if (!model.apiKey) return '本地 Ollama'

  try {
    return new URL(model.url).host
  } catch {
    return 'OpenAI 兼容接口'
  }
}

// 取模型名首段的前两个字符作为头像占位，例如 deepseek-r1 → DE
export const getModelBadge = (label: string) => {
  const [head = ''] = label.split(/[^a-zA-Z0-9]+/)

  return (head || label || 'AI').slice(0, 2).toUpperCase()
}

// 判断两条模型配置是否指同一项：优先用稳定 id，旧配置退回字段比较
export const isSameModel = (a: Partial<ModelInfo>, b: Partial<ModelInfo>) => {
  if (a.id && b.id) return a.id === b.id

  return (
    Boolean(a.label) &&
    a.label === b.label &&
    a.url === b.url &&
    a.apiKey === b.apiKey
  )
}
