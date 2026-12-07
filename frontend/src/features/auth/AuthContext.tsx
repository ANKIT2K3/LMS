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
  setSession: (session: AuthSession) => void
  signOut: () => void
  setPreviewRole: (role: Role | null) => void
}

const AuthContext = createContext<AuthState | null>(null)
const previewKey = 'lms.dev.preview-role'
const previewTokenKey = 'lms.dev.preview-token'

// Dev credentials keyed by role
const DEV_CREDENTIALS: Partial<Record<Role, { email: string; password: string }>> = {
  learner: { email: 'rahul@example.com', password: 'rahul@example.com' },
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

function readPreviewToken(): string | null {
  if (import.meta.env.DEV) {
    try { return sessionStorage.getItem(previewTokenKey) } catch { /* ok */ }
  }
  return null
}

// ── Eagerly restore token before any component renders ────────────────────────
// If a preview token was saved from a previous role-switch this session,
// inject it immediately so the interceptor has it before the first API call.
const _earlyToken = readPreviewToken()
console.log('[AuthContext] module init — earlyToken:', _earlyToken ? `${_earlyToken.slice(0, 20)}…` : 'NULL')
if (_earlyToken) setApiAccessToken(_earlyToken)
// ─────────────────────────────────────────────────────────────────────────────

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setRealSession] = useState<AuthSession | null>(null)
  const [previewRole, setPreviewRoleState] = useState(readPreviewRole)
  const previewTokenRef = useRef<string | null>(_earlyToken)

  const setPreviewRole = useCallback((role: Role | null) => {
    if (!import.meta.env.DEV) return
    setPreviewRoleState(role)
    try {
      if (role) sessionStorage.setItem(previewKey, role)
      else sessionStorage.removeItem(previewKey)
    } catch { /* ok */ }

    const creds = role ? DEV_CREDENTIALS[role] : undefined
    if (creds) {
      console.log('[AuthContext] setPreviewRole — firing login for', role)
      axios
        .post<{ data: { token: string } }>('/api/auth/login', creds)
        .then(res => {
          const token = res.data.data.token
          console.log('[AuthContext] login success — token:', token.slice(0, 20) + '…')
          previewTokenRef.current = token
          setApiAccessToken(token)
          try { sessionStorage.setItem(previewTokenKey, token) } catch { /* ok */ }
        })
        .catch((err) => {
          console.error('[AuthContext] login FAILED:', err)
          previewTokenRef.current = null
          setApiAccessToken(null)
          try { sessionStorage.removeItem(previewTokenKey) } catch { /* ok */ }
        })
    } else {
      previewTokenRef.current = null
      setApiAccessToken(null)
      try { sessionStorage.removeItem(previewTokenKey) } catch { /* ok */ }
    }
  }, [])

  const setSession = useCallback((nextSession: AuthSession) => {
    setPreviewRole(null)
    setApiAccessToken(nextSession.accessToken)
    setRealSession(nextSession)
  }, [setPreviewRole])

  const signOut = useCallback(() => {
    setApiAccessToken(null)
    setRealSession(null)
    setPreviewRole(null)
  }, [setPreviewRole])

  useEffect(() => onApiUnauthorized(signOut), [signOut])

  const previewUser: AuthUser | null = import.meta.env.DEV && previewRole
    ? { id: `preview-${previewRole}`, name: previewRole === 'trainer' ? 'Rahul Verma' : 'Samarth', role: previewRole }
    : null

  return (
    <AuthContext.Provider value={{
      user: session?.user ?? previewUser,
      isPreview: !session && !!previewUser,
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
