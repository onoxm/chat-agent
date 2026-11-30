import type { InitialStateType } from '@/store'

export type CommunicationType = keyof InitialStateType

export type { InitialStateType }

export type CommunicationPayload = {
  type: CommunicationType
  data: InitialStateType[CommunicationType]
}
