import type { PromptModeKey } from '@types'

export interface PromptMode {
  key: PromptModeKey
  label: string
  desc: string
  prompt: string
}

/** 内置对话模式：设置页作为默认值，新对话页可直接切换 */
export const PROMPT_MODES: PromptMode[] = [
  {
    key: 'general',
    label: '通用',
    desc: '日常问答、解释与信息整理',
    prompt: '你是一个乐于助人的 AI 助手，请准确、有条理地回答用户问题。'
  },
  {
    key: 'code',
    label: '编程',
    desc: '代码编写、审查与问题排查',
    prompt:
      '你是一个资深软件工程师。回答以可运行的代码和关键说明为主，避免无关内容。'
  },
  {
    key: 'writing',
    label: '写作',
    desc: '文案、邮件与内容润色',
    prompt:
      '你是一个中文写作助手。请在保留原意的前提下优化表达，使文字清晰、自然、有条理。'
  },
  {
    key: 'translate',
    label: '翻译',
    desc: '中英互译，保留语气与格式',
    prompt:
      '你是一个专业翻译。请准确翻译用户提供的内容，保留原文语气与格式，不要添加额外解释。'
  }
]

/** 读取某个模式的提示词；显式置空表示该模式不发送系统消息 */
export const getModePrompt = (
  overrides: Partial<Record<PromptModeKey, string>> | undefined,
  key: PromptModeKey
) => {
  const value = overrides?.[key]

  if (value !== undefined) return value

  return PROMPT_MODES.find(mode => mode.key === key)?.prompt ?? ''
}
