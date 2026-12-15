import { ModelOption, Verbosity } from '@types'

export interface ChatComposerProps {
  model: ModelOption
  isStreaming: boolean
  providers: ModelOption[]
  setModel: (model: ModelOption) => void
  verbosity: Verbosity
  onVerbosityChange: (verbosity: Verbosity) => void
  message: string
  onMessageChange: (value: string) => void
  onSend: () => void
  /** 生成中点击停止按钮 */
  onStop: () => void
}
