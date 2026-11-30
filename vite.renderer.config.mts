import autoRouter from '@onoxm/vite-plugin-auto-router/react'
import react from '@vitejs/plugin-react'
import Unocss from 'unocss/vite'
import { defineConfig } from 'vite'
import { fileURLToPath } from "node:url";

export const resolvePath = (
  path: string,
  base: string | URL = import.meta.url,
) => fileURLToPath(new URL(path, base));

// https://vitejs.dev/config
export default defineConfig({
  plugins: [
    react(),
    Unocss(),
    autoRouter({
      pagesDir: './renderer/pages'
    })
  ],
  resolve: {
    alias: {
      '@types': resolvePath('./types', import.meta.url),
      '@locales': resolvePath('./locales', import.meta.url),
      '@common': resolvePath('./common', import.meta.url),
      '@utils': resolvePath('./utils', import.meta.url),
      '@': resolvePath('./renderer', import.meta.url)
    }
  }
})
