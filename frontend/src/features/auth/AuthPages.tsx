import { useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import axios from 'axios'
import { AlertCircle, ArrowRight, BadgeCheck, Eye, EyeOff, GraduationCap, LineChart, LoaderCircle, LockKeyhole, Mail, Presentation, QrCode, UserRound } from 'lucide-react'
import { paths, postLoginPath } from '@/app/paths'
import type { Role } from '@/app/paths'
import { useAuth } from './AuthContext'
import { api } from '@/services/api'
import axios from 'axios'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { paths, postLoginPath, type Role } from '@/app/paths'
import { useAuth } from '@/features/auth/AuthContext'
import { Button, Card, CardBody, Input } from '@/components/ui'
import './auth.css'

type Mode = 'login' | 'register' | 'reset'
type ApiRole = 'LEARNER' | 'TRAINER'

const roleOptions: { value: ApiRole; label: string; role: Role; Icon: typeof GraduationCap }[] = [
  { value: 'LEARNER', label: 'Learner', role: 'learner', Icon: GraduationCap },
  { value: 'TRAINER', label: 'Trainer', role: 'trainer', Icon: Presentation },
]

const strengthLabel = ['Too short', 'Weak', 'Fair', 'Good', 'Strong']

function passwordStrength(value: string) {
  if (value.length < 10) return 0
  let score = 1
  if (value.length >= 12) score += 1
  if (/[a-z]/.test(value) && /[A-Z]/.test(value)) score += 1
  if (/\d/.test(value) && /[^A-Za-z0-9]/.test(value)) score += 1
  return Math.min(score, 4)
}

function errorMessage(error: unknown, fallback: string) {
  if (axios.isAxiosError(error)) {
    const message = error.response?.data?.message ?? error.response?.data?.error
    if (typeof message === 'string') return message
  }
  return fallback
}

function BrandPanel() {
  const highlights = [
    { Icon: BadgeCheck, title: 'One verified ledger', text: 'Online and classroom learning in one clear record.' },
    { Icon: QrCode, title: 'Simple session capture', text: 'Keep course participation easy to track.' },
    { Icon: LineChart, title: 'Useful role-based views', text: 'A focused workspace for learners and trainers.' },
  ]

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

      const res = await axios.post<AuthResponse>(`/api/auth/${mode === 'register' ? 'register' : 'login'}`, payload)

      const userRole = normalizeRole(res.data.role)
      setSession({
        user: { id: res.data.email, name: res.data.fullName, role: userRole },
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
    <aside className="auth-brand" aria-label="LearnTrack introduction">
      <div className="auth-brand__glow" aria-hidden="true" />
      <div className="auth-brand__grid" aria-hidden="true" />
      <Link to={paths.login} className="auth-wordmark">LearnTrack<span aria-hidden="true" /></Link>
      <div className="auth-brand__body">
        <p className="auth-brand__pill"><span />Learning management workspace</p>
        <h1>Every learning moment,<br /><span>verified and visible.</span></h1>
        <p className="auth-brand__lead">One place to plan, track and grow learning across your organisation.</p>
        <ul className="auth-highlights">
          {highlights.map(({ Icon, title, text }) => (
            <li key={title}>
              <span className="auth-highlight__icon"><Icon size={19} aria-hidden="true" /></span>
              <span><strong>{title}</strong><small>{text}</small></span>
            </li>
          ))}
        </ul>
      </div>
      <p className="auth-brand__footer">LearnTrack · Learning, made clear</p>
    </aside>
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
          <Button type="submit" disabled={busy}>{busy ? 'Please wait…' : submit}</Button>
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

function AuthShell({ children }: { children: ReactNode }) {
  return <div className="auth-experience"><BrandPanel />{children}</div>
}

function AuthForm({ mode }: { mode: Mode }) {
  const location = useLocation()
  const navigate = useNavigate()
  const { setSession } = useAuth()
  const [role, setRole] = useState<ApiRole>(() => {
    try { return sessionStorage.getItem('lms.last-role') === 'TRAINER' ? 'TRAINER' : 'LEARNER' } catch { return 'LEARNER' }
  })
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const isRegister = mode === 'register'
  const strength = passwordStrength(password)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    if (mode === 'reset') {
      setError('Password reset is not available yet. Please contact your LMS administrator.')
      return
    }
    setLoading(true)
    try {
      const payload = isRegister ? { fullName: fullName.trim(), email: email.trim(), password, role } : { email: email.trim(), password, role }
      const { data } = await api.post('/auth/' + (isRegister ? 'register' : 'login'), payload)
      const activeRole: Role = String(data.role).toLowerCase() === 'trainer' ? 'trainer' : 'learner'
      try { sessionStorage.setItem('lms.last-role', role) } catch { /* The session can continue without this preference. */ }
      setSession({
        accessToken: data.token,
        user: { id: data.email, name: data.fullName, role: activeRole },
      })
      navigate(postLoginPath(activeRole, location.state?.returnTo), { replace: true })
    } catch (submitError) {
      setError(errorMessage(submitError, isRegister ? 'Could not create your account. Check your details and try again.' : 'Could not log in. Check your email and password.'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthShell>
      <main className="auth-main" id="main-content">
        <section className="auth-panel" aria-labelledby="auth-title">
          <Link to={paths.login} className="auth-wordmark auth-wordmark--mobile">LearnTrack<span aria-hidden="true" /></Link>
          {mode !== 'reset' && (
            <div className="auth-tabs" aria-label="Authentication">
              <Link to={paths.login} aria-current={!isRegister ? 'page' : undefined} className={!isRegister ? 'is-active' : ''}>Sign in</Link>
              <Link to={paths.register} aria-current={isRegister ? 'page' : undefined} className={isRegister ? 'is-active' : ''}>Create account</Link>
            </div>
          )}
          <h2 id="auth-title">{mode === 'login' ? 'Welcome back' : isRegister ? 'Create your account' : 'Reset your password'}</h2>
          <p className="auth-subtitle">{mode === 'login' ? 'Sign in to continue to your learning workspace.' : isRegister ? 'Join LearnTrack and start building your learning record.' : 'Enter the email address for your account.'}</p>

          <form className="auth-form" onSubmit={submit}>
            {isRegister && <label className="auth-label" htmlFor="fullName">Full name<span className="auth-field"><UserRound size={18} /><input id="fullName" name="fullName" autoComplete="name" placeholder="Your full name" value={fullName} onChange={(event) => setFullName(event.target.value)} required /></span></label>}
            <label className="auth-label" htmlFor="email">Email address<span className="auth-field"><Mail size={18} /><input id="email" name="email" type="email" autoComplete="email" placeholder="name@company.com" value={email} onChange={(event) => setEmail(event.target.value)} required /></span></label>
            {mode !== 'reset' && <label className="auth-label" htmlFor="password">Password<span className="auth-field"><LockKeyhole size={18} /><input id="password" name="password" type={showPassword ? 'text' : 'password'} autoComplete={isRegister ? 'new-password' : 'current-password'} minLength={isRegister ? 10 : undefined} placeholder={isRegister ? 'At least 10 characters' : 'Enter your password'} value={password} onChange={(event) => setPassword(event.target.value)} required /><button type="button" className="auth-password-toggle" onClick={() => setShowPassword((visible) => !visible)} aria-label={showPassword ? 'Hide password' : 'Show password'}>{showPassword ? <EyeOff size={18} /> : <Eye size={18} />}</button></span></label>}

            {isRegister && password && <div className="auth-strength" aria-live="polite"><div>{[1, 2, 3, 4].map((item) => <span key={item} className={item <= strength ? `strength-${strength}` : ''} />)}</div><small>Password strength: {strengthLabel[strength]}</small></div>}
            {mode === 'login' && <div className="auth-form__meta"><span>Use your learner or trainer account</span><Link to={paths.forgotPassword}>Forgot password?</Link></div>}

            {mode !== 'reset' && <fieldset className="auth-role-picker"><legend>{isRegister ? 'I am joining as' : 'Sign in as'}</legend><div>{roleOptions.map(({ value, label, Icon }) => <button type="button" key={value} aria-pressed={role === value} className={role === value ? 'is-selected' : ''} onClick={() => setRole(value)}><Icon size={20} />{label}</button>)}</div>{isRegister && <small>You can add the other role later using the same account.</small>}</fieldset>}
            {isRegister && <p className="auth-role-note">Already have an account? Use your existing password to add this role.</p>}

            {error && <p className="auth-error" role="alert"><AlertCircle size={17} />{error}</p>}
            <button type="submit" className="auth-submit" disabled={loading}>{loading && <LoaderCircle size={18} className="auth-spinner" />}{loading ? (isRegister ? 'Creating account…' : 'Signing in…') : mode === 'reset' ? 'Send reset link' : isRegister ? 'Create account' : 'Sign in'}{!loading && <ArrowRight size={18} />}</button>
          </form>
          {mode === 'login' && <p className="auth-switch">New to LearnTrack? <Link to={paths.register} state={location.state}>Create an account</Link></p>}
          {isRegister && <p className="auth-switch">Already have an account? <Link to={paths.login} state={location.state}>Sign in</Link></p>}
          {mode === 'reset' && <p className="auth-switch"><Link to={paths.login}>Back to sign in</Link></p>}
        </section>
      </main>
    </AuthShell>
  )
}

export function LoginPage() { return <AuthForm key="login" mode="login" /> }
export function RegisterPage() { return <AuthForm key="register" mode="register" /> }
export function ForgotPasswordPage() { return <AuthForm key="reset" mode="reset" /> }
