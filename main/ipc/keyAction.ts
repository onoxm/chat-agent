import { CHANNELS } from '@types'
import { encryptApiKey } from '../security'
import { defineInvokeAction } from './define'

/** 渲染进程只提交新输入的明文，密文由主进程生成并落盘 */
export const encryptKey = defineInvokeAction(
  CHANNELS.ENCRYPT_KEY,
  'settings',
  (_, plain) => encryptApiKey(plain)
)
