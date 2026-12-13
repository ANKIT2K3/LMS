import { useState } from 'react'
import axios from 'axios'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { paths, postLoginPath, type Role } from '@/app/paths'
import { useAuth } from '@/features/auth/AuthContext'
import { api } from '@/services/api'
import { Button, Card, CardBody, Input, Spinner } from '@/components/ui'
import './auth.css'

type Mode = 'login' | 'register' | 'reset'

const copy = {
  login: { title: 'Log in', description: 'Access your LMS workspace.', submit: 'Log in' },
  register: { title: 'Create an account', description: 'Get started with LMS.', submit: 'Sign up' },
  reset: { title: 'Reset your password', description: 'Enter the email address for your account.', submit: 'Send reset link' },
} satisfies Record<Mode, { title: string; description: string; submit: string }>

interface AuthResponse {
  token: string
  email: string
  fullName: string
  role: string
}

function normalizeRole(role: string): Role {
  return role?.toLowerCase() === 'trainer' ? 'trainer' : 'learner'
}

function AuthForm({ mode }: { mode: Mode }) {
  const { state } = useLocation()
  const navigate = useNavigate()
  const { setSession } = useAuth()
  const [role, setRole] = useState<Role>('learner')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const { title, description, submit } = copy[mode]

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setNotice('')
    const form = new FormData(event.currentTarget)
    const email = String(form.get('email') ?? '').trim()
    const password = String(form.get('password') ?? '')

    if (mode === 'reset') {
      setNotice('If an account exists for that address, a reset link has been sent.')
      return
    }

    try {
      setBusy(true)
      const payload =
        mode === 'register'
          ? {
              fullName: String(form.get('name') ?? '').trim(),
              email,
              password,
              role: role.toUpperCase(),
            }
          : { email, password, role: role.toUpperCase() }

      const res = await api.post<AuthResponse>(`/auth/${mode === 'register' ? 'register' : 'login'}`, payload)

      const userRole = normalizeRole(res.data.role)
      setSession({
        user: { id: res.data.email, name: res.data.fullName, email: res.data.email, role: userRole },
        accessToken: res.data.token,
      })
      navigate(postLoginPath(userRole, (state as { returnTo?: unknown } | null)?.returnTo), { replace: true })
    } catch (e: unknown) {
      if (axios.isAxiosError(e)) {
        setError(e.response?.data?.error || e.response?.data?.message || 'Login failed. Please check your details.')
      } else {
        setError('Something went wrong. Please try again.')
      }
    } finally {
      setBusy(false)
    }
  }

  return (
    <Card className="auth-card" aria-labelledby="auth-title">
      <CardBody>
        <header className="auth-card__intro">
          <h1 id="auth-title">{title}</h1>
          <p>{description}</p>
        </header>
        <form className="auth-form" onSubmit={handleSubmit}>
          {mode === 'register' && <Input label="Full name" name="name" autoComplete="name" required />}
          <Input label="Email address" name="email" type="email" autoComplete="email" required />
          {mode !== 'reset' && (
            <Input
              label="Password"
              name="password"
              type="password"
              autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
              required
            />
          )}

          {mode !== 'reset' && (
            <div className="auth-form__role" role="radiogroup" aria-label="Account type">
              <label>
                <input
                  type="radio"
                  name="role"
                  value="learner"
                  checked={role === 'learner'}
                  onChange={() => setRole('learner')}
                />
                Learner
              </label>
              <label>
                <input
                  type="radio"
                  name="role"
                  value="trainer"
                  checked={role === 'trainer'}
                  onChange={() => setRole('trainer')}
                />
                Trainer
              </label>
            </div>
          )}

          {mode === 'login' && <Link className="auth-form__recovery" to={paths.forgotPassword} state={state}>Forgot password?</Link>}
          <Button type="submit" disabled={busy}>{busy ? <Spinner label="Please wait" inline /> : submit}</Button>
          <p className="auth-form__notice" role="status">
            {error && <span className="auth-form__error">{error}</span>}
            {!error && notice}
          </p>
        </form>
        <p className="auth-card__switch">
          {mode === 'login'
            ? <>New to LMS? <Link to={paths.register} state={state}>Sign up</Link></>
            : <Link to={paths.login} state={state}>{mode === 'register' ? 'Already have an account? Log in' : 'Back to log in'}</Link>}
        </p>
      </CardBody>
    </Card>
  )
}

export function LoginPage() {
  return <AuthForm key="login" mode="login" />
}

export function RegisterPage() {
  return <AuthForm key="register" mode="register" />
}

export function ForgotPasswordPage() {
  return <AuthForm key="reset" mode="reset" />
}
