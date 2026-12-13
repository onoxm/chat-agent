import {
  BACKUP_KIND,
  BACKUP_VERSION,
  CHANNELS,
  type BackupEnvelope,
  type BackupPayload,
  type BackupRestoreResult,
  type BackupSettings,
  type ModelInfo
} from '@types'
import { randomBytes } from 'node:crypto'
import { z } from 'zod/v4'
import {
  decryptApiKey,
  decryptWithKey,
  deriveKey,
  encryptApiKey,
  encryptWithKey,
  KDF,
  SALT_LEN
} from '../security'
import { configStore } from '../store'
import { defineInvokeAction } from './define'
import { readJsonFromDialog, writeJsonByDialog } from './fileDialog'
import { appConfigSchema, modelSchema, providersSchema } from './schemas'

/** 备份包专用 AAD，避免与其他密文混用 */
const BACKUP_AAD = 'backup-v1'

const emptyModel: ModelInfo = { label: '', url: '', apiKey: '' }

const backupEnvelopeSchema = z.object({
  kind: z.literal(BACKUP_KIND),
  version: z.literal(BACKUP_VERSION),
  createdAt: z.string(),
  settings: appConfigSchema,
  secrets: z.object({
    kdf: z.object({
      name: z.literal('scrypt'),
      N: z.literal(KDF.N),
      r: z.literal(KDF.r),
      p: z.literal(KDF.p),
      salt: z.string()
    }),
    cipher: z.object({
      alg: z.literal('aes-256-gcm'),
      iv: z.string(),
      tag: z.string(),
      data: z.string()
    })
  })
})

const backupPayloadSchema = z.object({
  providers: providersSchema,
  defaultModel: modelSchema
})

export const exportBackup = defineInvokeAction(
  CHANNELS.EXPORT_BACKUP,
  'settings',
  async (event, password) => {
    const pass = password.trim()

    if (pass.length < 8) throw new Error('备份密码至少 8 位')

    const {
      theme,
      language,
      asideShow,
      asideWidth,
      asideWidthScope,
      alwaysOnTop,
      promptModes,
      providers,
      defaultModel
    } = configStore.store

    const settings: BackupSettings = {
      theme,
      language,
      asideShow,
      asideWidth,
      asideWidthScope,
      alwaysOnTop,
      promptModes
    }

    const parsedProviders = providersSchema.safeParse(providers)

    if (!parsedProviders.success) throw new Error('模型配置结构不正确')

    // 备份包内保存明文 Key，再由备份密码整体加密；换机后与本机 DPAPI 无关
    const plainProviders = parsedProviders.data.map(model => ({
      ...model,
      apiKey: decryptApiKey(model.apiKey)
    }))

    const parsedDefaultModel = modelSchema.safeParse(defaultModel)
    const plainDefaultModel = parsedDefaultModel.success
      ? {
          ...parsedDefaultModel.data,
          apiKey: decryptApiKey(parsedDefaultModel.data.apiKey)
        }
      : (plainProviders[0] ?? emptyModel)

    const payload: BackupPayload = {
      providers: plainProviders,
      defaultModel: plainDefaultModel
    }

    const salt = randomBytes(SALT_LEN)
    const key = await deriveKey(pass, salt)
    const { iv, tag, ciphertext } = encryptWithKey(
      key,
      JSON.stringify(payload),
      BACKUP_AAD
    )

    const envelope: BackupEnvelope = {
      kind: BACKUP_KIND,
      version: BACKUP_VERSION,
      createdAt: new Date().toISOString(),
      settings,
      secrets: {
        kdf: {
          name: 'scrypt',
          N: KDF.N,
          r: KDF.r,
          p: KDF.p,
          salt: salt.toString('base64')
        },
        cipher: {
          alg: 'aes-256-gcm',
          iv: iv.toString('base64'),
          tag: tag.toString('base64'),
          data: ciphertext.toString('base64')
        }
      }
    }

    const date = new Date().toISOString().slice(0, 10)

    return writeJsonByDialog(
      event,
      '',
      `${BACKUP_KIND}-${date}.json`,
      envelope,
      '导出加密备份'
    )
  }
)

export const importBackup = defineInvokeAction(
  CHANNELS.IMPORT_BACKUP,
  'settings',
  async (event, password) => {
    const file = await readJsonFromDialog(event, '导入加密备份')

    if (file.canceled) return null

    const parsed = backupEnvelopeSchema.safeParse(file.data)

    if (!parsed.success) throw new Error('备份文件结构不正确')

    const { secrets: encrypted } = parsed.data

    let payload: z.infer<typeof backupPayloadSchema>

    try {
      const key = await deriveKey(
        password,
        Buffer.from(encrypted.kdf.salt, 'base64')
      )

      const plain = decryptWithKey(
        key,
        {
          iv: Buffer.from(encrypted.cipher.iv, 'base64'),
          tag: Buffer.from(encrypted.cipher.tag, 'base64'),
          ciphertext: Buffer.from(encrypted.cipher.data, 'base64')
        },
        BACKUP_AAD
      )

      payload = backupPayloadSchema.parse(JSON.parse(plain))
    } catch {
      throw new Error('备份密码错误或文件已损坏')
    }

    // 备份包内是明文 Key，导入后用本机 DPAPI 重新加密
    const toCipher = (value: string) => (value ? encryptApiKey(value) : '')

    const providers = payload.providers.map(model => ({
      ...model,
      apiKey: toCipher(model.apiKey)
    }))

    const exists = providers.some(
      model =>
        model.label === payload.defaultModel.label &&
        model.url === payload.defaultModel.url
    )
    const defaultModel = exists
      ? {
          ...payload.defaultModel,
          apiKey: toCipher(payload.defaultModel.apiKey)
        }
      : (providers[0] ?? emptyModel)

    configStore.set({ providers, defaultModel })

    return {
      settings: parsed.data.settings,
      providers,
      defaultModel
    } satisfies BackupRestoreResult
  }
)
