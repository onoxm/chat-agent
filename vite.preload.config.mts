import { defineConfig } from 'vite'
import { fileURLToPath } from "node:url";

export const resolvePath = (
  path: string,
  base: string | URL = import.meta.url,
) => fileURLToPath(new URL(path, base));

// https://vitejs.dev/config
export default defineConfig({
  resolve: {
    alias: {
      '@types': resolvePath('./types', import.meta.url),
      '@utils': resolvePath('./utils', import.meta.url)
    }
  }
})
