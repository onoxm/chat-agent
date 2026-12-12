import { configStore } from '../store'
import { decryptApiKey } from './apiKey'

/** 按模型标识从配置中取密钥，渲染进程不接触明文 */
export const resolveProviderApiKey = (model: string, url: string) => {
  const matched = (configStore.get('providers') ?? []).find(
    item => item.label === model && item.url === url
  )

  if (!matched?.apiKey) return ''

  return decryptApiKey(matched.apiKey)
}
