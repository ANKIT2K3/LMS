import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import type { Role } from '@/app/paths'
import { onApiUnauthorized, setApiAccessToken } from '@/services/api'
import axios from 'axios'

export interface AuthUser {
  id: string
  name: string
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
  const [session, setRealSession] = useState<AuthSession | null>(null)

  const setSession = useCallback((nextSession: AuthSession) => {
    setApiAccessToken(nextSession.accessToken)
    setRealSession(nextSession)
  }, [])

  const signOut = useCallback(() => {
    setApiAccessToken(null)
    setRealSession(null)
  }, [])

  useEffect(() => onApiUnauthorized(signOut), [signOut])

  return (
    <AuthContext.Provider value={{
      user: session?.user ?? null,
      setSession,
      signOut,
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
