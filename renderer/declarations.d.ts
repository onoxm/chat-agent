/// <reference types="@electron-forge/plugin-vite/forge-vite-env" />
import type { ElectronAPI } from '@types'

declare global {
  interface Window {
    api: ElectronAPI
  }
}
