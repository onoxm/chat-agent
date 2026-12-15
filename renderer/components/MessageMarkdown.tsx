import rehypeShikiFromHighlighter from '@shikijs/rehype/core'
import bash from '@shikijs/langs/bash'
import c from '@shikijs/langs/c'
import cpp from '@shikijs/langs/cpp'
import csharp from '@shikijs/langs/csharp'
import css from '@shikijs/langs/css'
import diff from '@shikijs/langs/diff'
import dockerfile from '@shikijs/langs/dockerfile'
import go from '@shikijs/langs/go'
import html from '@shikijs/langs/html'
import java from '@shikijs/langs/java'
import javascript from '@shikijs/langs/javascript'
import json from '@shikijs/langs/json'
import jsx from '@shikijs/langs/jsx'
import kotlin from '@shikijs/langs/kotlin'
import markdown from '@shikijs/langs/markdown'
import php from '@shikijs/langs/php'
import python from '@shikijs/langs/python'
import ruby from '@shikijs/langs/ruby'
import rust from '@shikijs/langs/rust'
import sql from '@shikijs/langs/sql'
import swift from '@shikijs/langs/swift'
import tsx from '@shikijs/langs/tsx'
import typescript from '@shikijs/langs/typescript'
import vue from '@shikijs/langs/vue'
import xml from '@shikijs/langs/xml'
import yaml from '@shikijs/langs/yaml'
import githubDark from '@shikijs/themes/github-dark'
import {
  findOpenFenceLanguage,
  Streamdown,
  type StreamdownProps
} from '@lobehub/streamdown'
import { CopyIcon } from '@phosphor-icons/react'
import { isValidElement, type ComponentProps, type ReactNode } from 'react'
import remarkGfm from 'remark-gfm'
import { createHighlighterCoreSync } from 'shiki/core'
import { createJavaScriptRegexEngine } from 'shiki/engine/javascript'
import { toast } from './Toast'

type MarkdownAnchorProps = ComponentProps<'a'> & { node?: unknown }

// 外链交给系统浏览器打开，避免渲染进程被导航走导致整个界面被替换
const MarkdownAnchor = ({ href, children }: MarkdownAnchorProps) => (
  <a
    href={href}
    title={href}
    onClick={event => {
      event.preventDefault()

      if (!href) return

      window.api.openExternal(href).catch(() => {})
    }}
  >
    {children}
  </a>
)

type MarkdownPreProps = ComponentProps<'pre'> & { node?: unknown }

// 高亮后的代码被拆成多层 span，复制时需要把纯文本重新拼起来
const extractText = (node: ReactNode): string => {
  if (typeof node === 'string') return node
  if (typeof node === 'number') return String(node)

  if (Array.isArray(node)) return node.map(extractText).join('')

  if (isValidElement<{ children?: ReactNode }>(node))
    return extractText(node.props.children)

  return ''
}

const MarkdownPre = ({ children }: MarkdownPreProps) => {
  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(
        extractText(children).replace(/\n$/, '')
      )
      toast.success('已复制代码')
    } catch {
      toast.error('复制失败')
    }
  }

  return (
    <div className="code-block relative">
      <button
        type="button"
        aria-label="复制代码"
        onClick={copyCode}
        className="code-copy absolute right-2 top-2 flex size-6.5 items-center justify-center rounded-[7px] bg-white/10 text-white/60 transition-colors hover:bg-white/20 hover:text-white"
      >
        <CopyIcon size={13} />
      </button>

      <pre>{children}</pre>
    </div>
  )
}

const markdownComponents = { a: MarkdownAnchor, pre: MarkdownPre }

// 插件与组件映射必须是稳定引用，否则每次渲染都会重建解析管线
const remarkPlugins = [remarkGfm]

// 只预加载对话里常见的高亮语言，避免把整套语法打进包
const themes = [githubDark]
const langs = [
  bash,
  c,
  cpp,
  csharp,
  css,
  diff,
  dockerfile,
  go,
  html,
  java,
  javascript,
  json,
  jsx,
  kotlin,
  markdown,
  php,
  python,
  ruby,
  rust,
  sql,
  swift,
  tsx,
  typescript,
  vue,
  xml,
  yaml
]

// Streamdown 内部用 runSync 解析 Markdown，异步插件会直接报错，
// 因此这里必须用同步 highlighter（JS 引擎，不依赖 WASM 加载）
const highlighter = createHighlighterCoreSync({
  themes,
  langs,
  engine: createJavaScriptRegexEngine({ forgiving: true })
})
// 代码块在所有主题下统一使用暗色配色，避免浅色主题下低对比度看不清
const shikiOptions = {
  theme: 'github-dark',
  // 未预加载的语言退化为纯文本，避免整块代码渲染失败
  fallbackLanguage: 'text'
}

const rehypePlugins: NonNullable<StreamdownProps['rehypePlugins']> = [
  [rehypeShikiFromHighlighter, highlighter, shikiOptions]
]

interface MessageMarkdownProps {
  content: string
  streaming?: boolean
}

export const MessageMarkdown = ({
  content,
  streaming = false
}: MessageMarkdownProps) => {
  // 正在输出且最后一个代码围栏未闭合时，该代码块还没写完，先不显示复制按钮
  const openFence = streaming && findOpenFenceLanguage(content) !== null

  return (
    <div
      className="md-body select-text"
      data-open-fence={openFence ? '' : undefined}
    >
      <Streamdown
        content={content}
        remarkPlugins={remarkPlugins}
        rehypePlugins={rehypePlugins}
        components={markdownComponents}
      />
    </div>
  )
}
