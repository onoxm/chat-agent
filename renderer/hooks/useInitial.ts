import { event } from '@/event'
import { useStore } from '@/store'
import { CHANNELS, CommunicationPayload } from '@types'
import { useTheme } from 'ono-react-element'
import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { useLocation, useNavigate } from 'react-router'

export const useInitial = () => {
  const location = useLocation()
  const navigate = useNavigate()

  const { i18n } = useTranslation()
  const { theme, language } = useStore(['theme', 'language'])

  const redirectWindow = () => {
    const windowName = (new URLSearchParams(location.search).get('window') ??
      'main') as string
    if (windowName === 'main') return navigate('/chat/new')
    else if (windowName === 'settings') navigate('/settings/common')
  }

  const { cycleTheme } = useTheme({
    theme,
    onDark: () => document.documentElement.classList.add('dark'),
    onLight: () => document.documentElement.classList.remove('dark')
  })

  useEffect(() => {
    // payload 是判别联合，type 与 data 一一配对，写入时不需要整体断言
    const applyPayload = (payload: CommunicationPayload) => {
      useStore.setState(state => ({ ...state, [payload.type]: payload.data }))
    }

    const unsubscribe = window.api.onState(
      CHANNELS.ON_WINDOW_STATE,
      applyPayload
    )

    redirectWindow()

    return unsubscribe
  }, [])

  useEffect(() => {
    event.clear('change-theme')
    event.on('change-theme', cb => cb(cycleTheme()))
  }, [theme])

  useEffect(() => {
    if (language) i18n.changeLanguage(language)
  }, [language])

  // 首次加载时同步窗口当前是否最大化
  useEffect(() => {
    window.api.getCurrentWindowState('maximized').then(value => {
      useStore.setState({ maximized: Boolean(value) })
    })
  }, [])
}
