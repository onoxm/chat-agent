import type { InitialStateType } from '@/store'

export type CommunicationType = keyof InitialStateType

export type { InitialStateType }

// 判别联合：type 决定 data 的具体类型，消费方按 type 收窄即可拿到精确类型
export type CommunicationPayload = {
  [K in CommunicationType]: { type: K; data: InitialStateType[K] }
}[CommunicationType]
