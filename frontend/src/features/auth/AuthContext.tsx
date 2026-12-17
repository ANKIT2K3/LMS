import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import type { Role } from '@/app/paths'
import { api, onApiUnauthorized, setApiAccessToken } from '@/services/api'

export interface AuthUser { id: string; name: string; email?: string; role: Role; availableRoles?: Role[] }
export interface AuthSession { user: AuthUser; accessToken: string }
type ApiRole = 'LEARNER' | 'TRAINER'
export type AuthResponse = { token: string; email: string; fullName: string; role: ApiRole; availableRoles: ApiRole[] }

function toRole(role: ApiRole): Role {
  return role === 'TRAINER' ? 'trainer' : 'learner'
}

export function sessionFromResponse(data: AuthResponse): AuthSession {
  return {
    accessToken: data.token,
    user: { id: data.email, name: data.fullName, email: data.email, role: toRole(data.role),
      availableRoles: data.availableRoles?.map(toRole) },
  }
}

type AuthState = {
  user: AuthUser | null
  isAuthenticated: boolean
  setSession: (session: AuthSession) => void
  switchRole: (role: Role) => Promise<boolean>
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
  const currentSession = useRef(session)
  const setSession = useCallback((nextSession: AuthSession) => {
    currentSession.current = nextSession
    setApiAccessToken(nextSession.accessToken)
    setRealSession(nextSession)
    try { sessionStorage.setItem(sessionKey, JSON.stringify(nextSession)) } catch { /* Continue in memory. */ }
  }, [])
  const signOut = useCallback(() => {
    currentSession.current = null
    setApiAccessToken(null)
    setRealSession(null)
    try { sessionStorage.removeItem(sessionKey) } catch { /* Continue in memory. */ }
  }, [])
  const switchRole = useCallback(async (role: Role) => {
    const previous = currentSession.current
    if (!previous?.user.availableRoles?.includes(role) || role === previous.user.role) return false
    const { data } = await api.post<AuthResponse>('/auth/switch-role', { role: role.toUpperCase() })
    if (currentSession.current !== previous) return false
    setSession(sessionFromResponse(data))
    return true
  }, [setSession])
  useEffect(() => onApiUnauthorized(signOut), [signOut])
  useEffect(() => {
    if (!session || session.user.availableRoles) return
    const controller = new AbortController()
    void api.get<ApiRole[]>('/auth/roles', { signal: controller.signal }).then(({ data }) => {
      if (!controller.signal.aborted && currentSession.current === session) {
        setSession({ ...session, user: { ...session.user, availableRoles: data.map(toRole) } })
      }
    }).catch(() => { /* Existing sessions can continue when role discovery is unavailable. */ })
    return () => controller.abort()
  }, [session, setSession])
  return (
    <AuthContext.Provider value={{ user: session?.user ?? null, isAuthenticated: !!session, setSession, switchRole, signOut }}>
      {children}
    </AuthContext.Provider>
  )
}
export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used within AuthProvider')
  return context
}
