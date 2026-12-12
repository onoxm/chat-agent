import { safeStorage } from 'electron'

/** 新格式前缀：密文由当前系统账户的 safeStorage（Windows DPAPI）加密 */
export const API_KEY_PREFIX = 'ss1:'

const isSafeStorageApiKey = (value: string) => value.startsWith(API_KEY_PREFIX)

export const encryptApiKey = (plain: string): string => {
  if (!plain) return ''

  if (!safeStorage.isEncryptionAvailable())
    throw new Error('系统密钥服务不可用，无法加密 API Key')

  return API_KEY_PREFIX + safeStorage.encryptString(plain).toString('base64')
}

export const decryptApiKey = (cipher: string): string => {
  if (!cipher) return ''

  if (!isSafeStorageApiKey(cipher)) throw new Error('不支持的 API Key 格式')

  if (!safeStorage.isEncryptionAvailable())
    throw new Error('系统密钥服务不可用，无法解密 API Key')

  try {
    return safeStorage.decryptString(
      Buffer.from(cipher.slice(API_KEY_PREFIX.length), 'base64')
    )
  } catch {
    throw new Error('API Key 解密失败，可能是系统密钥环境已变化')
  }
}
