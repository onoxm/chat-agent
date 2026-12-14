import { toast as baseToast } from 'ono-react-element'
import './Toast.css'

type ToastType = 'success' | 'error' | 'warning'

interface ToastOptions {
  /** 展示时长，默认 2400ms */
  duration?: number
}

/** 统一项目风格的轻提示：白底细边 + 语义色图标 */
const show = (type: ToastType, message: string, options: ToastOptions = {}) =>
  baseToast[type]({
    message,
    duration: options.duration ?? 2400,
    className: `app-toast app-toast-${type}`
  })

export const toast = {
  success: (message: string, options?: ToastOptions) =>
    show('success', message, options),
  error: (message: string, options?: ToastOptions) =>
    show('error', message, options),
  warning: (message: string, options?: ToastOptions) =>
    show('warning', message, options)
}
