import { configStore } from '../store'
import { decryptApiKey } from './apiKey'

/** 按模型名定位所属供应商并解密密钥，渲染进程不接触明文 */
export const resolveProviderApiKey = (model: string, url: string) => {
  const providers = configStore.get('providers') ?? []

  // 同名模型可能出现在多个供应商，优先用服务地址区分
  const matched =
    providers.find(
      provider =>
        provider.models.some(item => item.label === model) &&
        (!url || provider.url === url)
    ) ??
    providers.find(provider =>
      provider.models.some(item => item.label === model)
    )

  if (!matched?.apiKey) return ''

  return decryptApiKey(matched.apiKey)
}
