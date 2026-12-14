import { z } from 'zod/v4'

/** 供应商下的单个模型，只保存名称与标识 */
export const providerModelSchema = z.object({
  id: z.string(),
  label: z.string()
})

/** 两级结构：供应商持有共享地址与密钥，模型只保存名称 */
export const providerSchema = z.object({
  id: z.string(),
  name: z.string().optional(),
  url: z.string(),
  apiKey: z.string(),
  models: z.array(providerModelSchema)
})

export const providersSchema = z.array(providerSchema)

/** 默认模型引用；未设置默认模型时两个 id 缺省 */
export const defaultRefSchema = z.object({
  providerId: z.string().optional(),
  modelId: z.string().optional(),
  label: z.string(),
  url: z.string()
})

// 通用设置的结构校验，字段均可缺省；模型与口令由加密备份单独处理
export const appConfigSchema = z.object({
  theme: z.enum(['light', 'dark', 'system']).optional(),
  language: z.string().optional(),
  asideShow: z.boolean().optional(),
  asideWidth: z.number().optional(),
  asideWidthScope: z.tuple([z.number(), z.number()]).optional(),
  alwaysOnTop: z.boolean().optional(),
  promptModes: z.record(z.string(), z.string()).optional()
})
