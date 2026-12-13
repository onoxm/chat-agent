export interface ModelInfo {
  /** 稳定标识，用于列表渲染与默认模型关联；旧配置可能没有，读取后会补齐 */
  id?: string
  label: string
  url: string
  apiKey: string
}
