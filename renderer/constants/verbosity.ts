import type { Verbosity } from '@types'

/** 详细为默认，不追加任何指令；简洁追加一句风格要求 */
const VERBOSITY_INSTRUCTIONS: Record<Verbosity, string> = {
  detailed: '',
  concise: '请用简洁、直接的方式回答，避免展开和重复。'
}

/** 把角色提示词与详略风格合并成最终的系统提示词 */
export const composeSystemPrompt = (base: string, verbosity: Verbosity) =>
  [base.trim(), VERBOSITY_INSTRUCTIONS[verbosity]].filter(Boolean).join('\n\n')
