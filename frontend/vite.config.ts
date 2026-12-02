import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': decodeURIComponent(new URL('./src', import.meta.url).pathname).replace(/^\/(?=[a-z]:)/i, ''),
    },
  },
  server: {
    proxy: {
      '/api': 'http://127.0.0.1:8081',
    },
  },
})
