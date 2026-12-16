import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', '')
  const apiTarget = env.VITE_PROXY_TARGET?.trim() || 'http://localhost:8081'

  return {
    plugins: [react()],
    resolve: {
      alias: {
        '@': decodeURIComponent(new URL('./src', import.meta.url).pathname).replace(/^\/(?=[a-z]:)/i, ''),
      },
    },
    server: {
      proxy: {
        '/api': apiTarget,
      },
    },
  }
})
