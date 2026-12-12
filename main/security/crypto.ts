import {
  createCipheriv,
  createDecipheriv,
  randomBytes,
  scrypt
} from 'node:crypto'

export const SALT_LEN = 16
export const IV_LEN = 12
export const KEY_LEN = 32

// KDF 参数随版本固化，不要运行时改动；要升级就换 AAD 版本
// N=2^15, r=8 需要 32MiB，正好顶到 Node 默认 maxmem 上限，需显式放宽
export const KDF = { N: 2 ** 15, r: 8, p: 1, maxmem: 64 * 1024 * 1024 }

export const deriveKey = (password: string, salt: Buffer) =>
  new Promise<Buffer>((resolve, reject) =>
    scrypt(password, salt, KEY_LEN, KDF, (err, key) =>
      err ? reject(err) : resolve(key)
    )
  )

export interface CipherParts {
  iv: Buffer
  tag: Buffer
  ciphertext: Buffer
}

/** AES-256-GCM 加密；aad 绑定用途与版本，防止密文被挪到别的语义上 */
export const encryptWithKey = (
  key: Buffer,
  plain: string,
  aad: string
): CipherParts => {
  const iv = randomBytes(IV_LEN)
  const cipher = createCipheriv('aes-256-gcm', key, iv)
  cipher.setAAD(Buffer.from(aad))

  const ciphertext = Buffer.concat([
    cipher.update(plain, 'utf8'),
    cipher.final()
  ])

  return { iv, tag: cipher.getAuthTag(), ciphertext }
}

export const decryptWithKey = (
  key: Buffer,
  { iv, tag, ciphertext }: CipherParts,
  aad: string
): string => {
  const decipher = createDecipheriv('aes-256-gcm', key, iv)
  decipher.setAAD(Buffer.from(aad))
  decipher.setAuthTag(tag)

  return Buffer.concat([
    decipher.update(ciphertext),
    decipher.final()
  ]).toString('utf8')
}
