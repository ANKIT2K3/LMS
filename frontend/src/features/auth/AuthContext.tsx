import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import type { Role } from '@/app/paths'
import { onApiUnauthorized, setApiAccessToken } from '@/services/api'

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

function readPreviewRole(): Role | null {
  if (import.meta.env.DEV) {
    try {
      const role = sessionStorage.getItem(previewKey)
      if (role === 'trainer' || role === 'learner') return role
    } catch {
      // Preview still works in memory when browser storage is unavailable.
    }
  }
  return null
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setRealSession] = useState<AuthSession | null>(null)
  const [previewRole, setPreviewRoleState] = useState(readPreviewRole)

  const setPreviewRole = useCallback((role: Role | null) => {
    if (!import.meta.env.DEV) return
    setPreviewRoleState(role)
    try {
      if (role) sessionStorage.setItem(previewKey, role)
      else sessionStorage.removeItem(previewKey)
    } catch {
      // The in-memory selection remains available.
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
    ? { id: `preview-${previewRole}`, name: previewRole === 'trainer' ? 'Trainer Preview' : 'Learner Preview', role: previewRole }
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
