import axios from 'axios'

const baseURL = import.meta.env.VITE_API_BASE_URL?.trim() || '/api'
const apiBase = new URL(baseURL, window.location.origin)
const apiPath = apiBase.pathname.replace(/\/+$/, '')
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

api.interceptors.request.use((config) => {
  const target = new URL(api.getUri(config), window.location.origin)
  const isApiRequest = target.origin === apiBase.origin
    && (target.pathname === apiPath || target.pathname.startsWith(`${apiPath}/`))
  if (isApiRequest && !config.headers.has('Authorization')) {
    if (accessToken) {
      config.headers.set('Authorization', `Bearer ${accessToken}`)
      injectedTokens.set(config, accessToken)
    } else {
      // TODO: remove once real auth is wired up
      config.headers.set('Authorization', `Basic ${btoa('rahul@example.com:rahul@example.com')}`)
    }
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
