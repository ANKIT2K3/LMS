import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import type { Role } from '@/app/paths'
import { api, onApiUnauthorized, setApiAccessToken } from '@/services/api'

export interface AuthUser {
  id: string
  name: string
  email?: string
  role: Role
}

export interface AuthSession {
  user: AuthUser
  accessToken: string
}

type AuthState = {
  user: AuthUser | null
  isPreview: boolean
  previewReady: boolean
  setSession: (session: AuthSession) => void
  signOut: () => void
  setPreviewRole: (role: Role | null) => void
}

const AuthContext = createContext<AuthState | null>(null)
const previewKey = 'lms.dev.preview-role'
const previewTokenKey = 'lms.dev.preview-token'
const sessionKey = 'lms.auth.session.v1'

function readStoredSession(): AuthSession | null {
  try {
    const raw = sessionStorage.getItem(sessionKey) ?? localStorage.getItem(sessionKey)
    const parsed = JSON.parse(raw || 'null') as AuthSession | null
    if (parsed?.user?.name && parsed?.accessToken) return parsed
  } catch { /* ok */ }
  return null
}

// Dev credentials keyed by role
const DEV_CREDENTIALS: Partial<Record<Role, { email: string; password: string; role: string }>> = {
  learner: { email: 'sohel@example.com', password: 'sohel@example.com', role: 'LEARNER' },
  trainer: { email: 'ananya@example.com', password: 'ananya@example.com', role: 'TRAINER' },
}

function readPreviewRole(): Role | null {
  if (import.meta.env.DEV) {
    try {
      const role = sessionStorage.getItem(previewKey)
      if (role === 'trainer' || role === 'learner') return role
    } catch { /* ok */ }
  }
  return null
}

function readPreviewToken(): { token: string; name: string | null } | null {
  if (import.meta.env.DEV) {
    try {
      const raw = sessionStorage.getItem(previewTokenKey)
      if (!raw) return null
      try {
        const parsed = JSON.parse(raw) as { token: string; name?: string }
        return parsed?.token ? { token: parsed.token, name: parsed.name ?? null } : null
      } catch {
        // Legacy entry: a bare token string from before names were stored.
        return { token: raw, name: null }
      }
    } catch { return null }
  }
  return null
}

// ── Eagerly restore token + name before any component renders ────────────────
// If a preview login was saved from a previous role-switch this session,
// inject it immediately so the interceptor has it before the first API call.
const _earlyPreview = readPreviewToken()
console.log('[AuthContext] module init — earlyToken:', _earlyPreview?.token ? `${_earlyPreview.token.slice(0, 20)}…` : 'NULL')
if (_earlyPreview?.token) setApiAccessToken(_earlyPreview.token)
// ─────────────────────────────────────────────────────────────────────────────

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setRealSession] = useState<AuthSession | null>(() => {
    const stored = readStoredSession()
    if (stored) setApiAccessToken(stored.accessToken)
    return stored
  })
  const [previewRole, setPreviewRoleState] = useState(readPreviewRole)
  const [previewReady, setPreviewReady] = useState(() => {
    // If we restored a token from sessionStorage, we're ready immediately.
    // If no preview role is active at all, also ready (nothing to wait for).
    return !!_earlyPreview?.token || !readPreviewRole()
  })
  const previewTokenRef = useRef<string | null>(_earlyPreview?.token ?? null)
  const [previewName, setPreviewName] = useState<string | null>(_earlyPreview?.name ?? null)

  const setPreviewRole = useCallback((role: Role | null) => {
    if (!import.meta.env.DEV) return
    setPreviewRoleState(role)
    setPreviewName(null)
    try {
      if (role) sessionStorage.setItem(previewKey, role)
      else sessionStorage.removeItem(previewKey)
    } catch { /* ok */ }

    const creds = role ? DEV_CREDENTIALS[role] : undefined
    if (creds) {
      setPreviewReady(false)
      console.log('[AuthContext] setPreviewRole — firing login for', role)
      api
        .post<{ token: string; email: string; fullName: string; role: string }>('/auth/login', creds)
        .then(res => {
          const token = res.data.token
          console.log('[AuthContext] login success — token:', token.slice(0, 20) + '…')
          previewTokenRef.current = token
          setApiAccessToken(token)
          setPreviewName(res.data.fullName)
          try {
            sessionStorage.setItem(previewTokenKey, JSON.stringify({ token, name: res.data.fullName }))
          } catch { /* ok */ }
        })
        .catch((err) => {
          console.error('[AuthContext] login FAILED:', err)
          previewTokenRef.current = null
          setApiAccessToken(null)
          try { sessionStorage.removeItem(previewTokenKey) } catch { /* ok */ }
        })
        .finally(() => setPreviewReady(true))
    } else {
      previewTokenRef.current = null
      setApiAccessToken(null)
      setPreviewReady(true)
      try { sessionStorage.removeItem(previewTokenKey) } catch { /* ok */ }
    }
  }, [])

  const setSession = useCallback((nextSession: AuthSession) => {
    setPreviewRole(null)
    setApiAccessToken(nextSession.accessToken)
    setRealSession(nextSession)
    try { localStorage.setItem(sessionKey, JSON.stringify(nextSession)) } catch { /* ok */ }
  }, [setPreviewRole])

  const signOut = useCallback(() => {
    setApiAccessToken(null)
    setRealSession(null)
    setPreviewRole(null)
    try {
      localStorage.removeItem(sessionKey)
      sessionStorage.removeItem(sessionKey)
    } catch { /* ok */ }
  }, [setPreviewRole])

  useEffect(() => onApiUnauthorized(signOut), [signOut])

  // If a preview role is active but we have no name (e.g. page refresh with a
  // legacy token), re-run the preview login so the real fullName is fetched.
  useEffect(() => {
    if (import.meta.env.DEV && !session && previewRole && !previewName) {
      setPreviewRole(previewRole)
    }
  }, [session, previewRole, previewName, setPreviewRole])

  const previewUser: AuthUser | null = import.meta.env.DEV && previewRole
    ? {
        id: `preview-${previewRole}`,
        name: previewName ?? 'Preview user',
        email: DEV_CREDENTIALS[previewRole]?.email,
        role: previewRole,
      }
    : null

  return (
    <AuthContext.Provider value={{
      user: session?.user ?? previewUser,
      isPreview: !session && !!previewUser,
      previewReady: !!session || previewReady,
      setSession,
      signOut,
      setPreviewRole,
    }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used within AuthProvider')
  return context
}
