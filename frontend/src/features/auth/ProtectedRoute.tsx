import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { paths, postLoginPath, roleHome } from '@/app/paths'
import type { Role } from '@/app/paths'
import { useAuth } from './AuthContext'

export function ProtectedRoute({ role }: { role: Role }) {
  const { user } = useAuth()
  const { pathname, search, hash } = useLocation()
  if (!user) return <Navigate to={paths.login} replace state={{ returnTo: pathname + search + hash }} />
  if (user.role !== role) return <Navigate to={roleHome(user.role)} replace />
  return <Outlet />
}

export function GuestRoute() {
  const { user } = useAuth()
  const { state } = useLocation()
  return user ? <Navigate to={postLoginPath(user.role, state?.returnTo)} replace /> : <Outlet />
}
