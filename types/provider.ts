/** 供应商下的单个模型，只保存名称；地址与密钥由供应商统一提供 */
export interface ProviderModel {
  /** 稳定标识，用于列表渲染与默认模型关联；旧配置可能没有，读取后会补齐 */
  id?: string
  label: string
}

/** 一个供应商共享同一组服务地址与 API Key，可包含多个模型 */
export interface ProviderInfo {
  /** 稳定标识，用于列表渲染与默认模型关联；旧配置可能没有，读取后会补齐 */
  id?: string
  /** 供应商名称，仅用于界面展示，可留空 */
  name?: string
  url: string
  apiKey: string
  models: ProviderModel[]
}

/** 聊天侧使用的扁平模型选项：供应商字段与模型名合并后传给主进程 */
export interface ModelOption {
  label: string
  url: string
  apiKey: string
  providerId?: string
  modelId?: string
  /** 供应商名称，仅用于界面展示 */
  providerName?: string
}

/** 默认模型只保存引用，避免复制密钥与地址 */
export interface ProviderModelRef {
  providerId?: string
  modelId?: string
  label: string
  url: string
}
