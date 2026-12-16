import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import type { Role } from '@/app/paths'
import { onApiUnauthorized, setApiAccessToken } from '@/services/api'

export interface AuthUser { id: string; name: string; email?: string; role: Role }
export interface AuthSession { user: AuthUser; accessToken: string }
type AuthState = {
  user: AuthUser | null
  isAuthenticated: boolean
  setSession: (session: AuthSession) => void
  signOut: () => void
}
const AuthContext = createContext<AuthState | null>(null)
const sessionKey = 'lms.auth.session.v1'

function restoreSession(): AuthSession | null {
  let session: AuthSession | null = null
  try {
    const parsed = JSON.parse(sessionStorage.getItem(sessionKey) || 'null') as AuthSession | null
    if (typeof parsed?.user?.id === 'string' && typeof parsed.user.name === 'string'
      && (parsed.user.role === 'learner' || parsed.user.role === 'trainer')
      && typeof parsed.accessToken === 'string' && parsed.accessToken) session = parsed
  } catch { /* Storage may be unavailable or contain an invalid session. */ }
  // Restore before child components issue their first API request.
  setApiAccessToken(session?.accessToken ?? null)
  return session
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setRealSession] = useState<AuthSession | null>(restoreSession)
  const setSession = useCallback((nextSession: AuthSession) => {
    setApiAccessToken(nextSession.accessToken)
    setRealSession(nextSession)
    try { sessionStorage.setItem(sessionKey, JSON.stringify(nextSession)) } catch { /* Continue in memory. */ }
  }, [])
  const signOut = useCallback(() => {
    setApiAccessToken(null)
    setRealSession(null)
    try { sessionStorage.removeItem(sessionKey) } catch { /* Continue in memory. */ }
  }, [])
  useEffect(() => onApiUnauthorized(signOut), [signOut])
  return (
    <AuthContext.Provider value={{ user: session?.user ?? null, isAuthenticated: !!session, setSession, signOut }}>
      {children}
    </AuthContext.Provider>
  )
}
export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used within AuthProvider')
  return context
}
