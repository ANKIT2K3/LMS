import axios from 'axios'

const baseURL = import.meta.env.VITE_API_BASE_URL?.trim()
if (!baseURL) {
  throw new Error('VITE_API_BASE_URL must be configured with the backend API URL')
}
const injectedTokens = new WeakMap<object, string>()
let accessToken: string | null = null
let onUnauthorized: (() => void) | undefined

export const api = axios.create({
  baseURL,
  timeout: 15_000,
  headers: { Accept: 'application/json' },
})

export function setApiAccessToken(token: string | null) {
  accessToken = token
}

export function onApiUnauthorized(callback: () => void) {
  onUnauthorized = callback
  return () => {
    if (onUnauthorized === callback) onUnauthorized = undefined
  }
}

// Attach Bearer token to every request made via the `api` instance
api.interceptors.request.use((config) => {
  console.log('[api] interceptor fired', config.url, '| accessToken:', accessToken ? `${accessToken.slice(0, 20)}…` : 'NULL')
  if (accessToken && !config.headers.has('Authorization')) {
    config.headers.set('Authorization', `Bearer ${accessToken}`)
    injectedTokens.set(config, accessToken)
    console.log('[api] Bearer injected for', config.url)
  } else if (!accessToken) {
    console.warn('[api] NO TOKEN — skipping Authorization header for', config.url)
  }
  return config
})

api.interceptors.response.use(undefined, (error: unknown) => {
  if (axios.isAxiosError(error) && error.response?.status === 401 && error.config) {
    const sentToken = injectedTokens.get(error.config)
    if (sentToken && sentToken === accessToken) onUnauthorized?.()
  }
  return Promise.reject(error)
})
