import { Navigate } from 'react-router-dom'
import type { RouteObject } from 'react-router-dom'
import { ForgotPasswordPage, LoginPage, RegisterPage } from './AuthPages'

export const authRoutes: RouteObject[] = [
  { index: true, element: <Navigate to="login" replace /> },
  { path: 'login', Component: LoginPage },
  { path: 'register', Component: RegisterPage },
  { path: 'forgot-password', Component: ForgotPasswordPage },
]
