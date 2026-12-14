import type { ConfigState, ProviderInfo, ProviderModelRef } from '@types'
import { app } from 'electron'
import Store from 'electron-store'

/** 本地配置，落盘在 userData/config.json */
export const configStore = new Store<ConfigState>({ name: 'config' })

/** 初始化对话数据目录：只在为空时落到桌面，之后所有使用方都拿到非空值 */
export const ensureConversationsDataPath = () => {
  if (configStore.get('conversationsDataPath')) return

  configStore.set('conversationsDataPath', app.getPath('desktop'))
}

/** 校正默认模型引用：模型被删除时返回空引用 */
export const normalizeDefaultProvider = (
  input: unknown,
  providers: ProviderInfo[]
): ProviderModelRef => {
  const empty: ProviderModelRef = { label: '', url: '' }

  if (!input || typeof input !== 'object') return empty

  const raw = input as Record<string, unknown>
  const providerId = raw.providerId
  const modelId = raw.modelId

  if (typeof providerId !== 'string' || typeof modelId !== 'string')
    return empty

  const provider = providers.find(item => item.id === providerId)
  const model = provider?.models.find(item => item.id === modelId)

  if (!provider || !model?.label) return empty

  return {
    providerId: provider.id,
    modelId: model.id,
    label: model.label,
    url: provider.url
  }
}
