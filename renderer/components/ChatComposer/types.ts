import { ModelInfo, Verbosity } from '@types'

export interface ChatComposerProps {
  model: ModelInfo
  isStreaming: boolean
  providers: ModelInfo[]
  setModel: (model: ModelInfo) => void
  verbosity: Verbosity
  onVerbosityChange: (verbosity: Verbosity) => void
  message: string
  onMessageChange: (value: string) => void
  onSend: () => void
}
