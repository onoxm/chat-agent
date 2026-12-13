import { z } from 'zod/v4'

export const modelSchema = z.object({
  label: z.string(),
  url: z.string(),
  apiKey: z.string()
})

export const providersSchema = z.array(modelSchema)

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
