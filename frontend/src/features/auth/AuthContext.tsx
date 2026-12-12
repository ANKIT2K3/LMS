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
  setSession: (session: AuthSession) => void
  signOut: () => void
}

const AuthContext = createContext<AuthState | null>(null)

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
