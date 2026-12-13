import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', 'VITE_')
  const apiBaseUrl =
    env.VITE_API_BASE_URL?.trim() || 'http://localhost:8081/api'
  return {
    plugins: [react()],
    define: {
      'import.meta.env.VITE_API_BASE_URL': JSON.stringify(apiBaseUrl),
    },
    resolve: {
      alias: {
        '@': decodeURIComponent(new URL('./src', import.meta.url).pathname).replace(/^\/(?=[a-z]:)/i, ''),
      },
    },
  }
})
