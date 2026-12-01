import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { paths } from '@/app/paths'
import { Button, Card, CardBody, Input } from '@/components/ui'
import './auth.css'

type Mode = 'login' | 'register' | 'reset'

const copy = {
  login: { title: 'Log in', description: 'Access your LMS workspace.', submit: 'Log in' },
  register: { title: 'Create an account', description: 'Get started with LMS.', submit: 'Sign up' },
  reset: { title: 'Reset your password', description: 'Enter the email address for your account.', submit: 'Send reset link' },
} satisfies Record<Mode, { title: string; description: string; submit: string }>

function AuthForm({ mode }: { mode: Mode }) {
  const { state } = useLocation()
  const [submitted, setSubmitted] = useState(false)
  const { title, description, submit } = copy[mode]

  return (
    <Card className="auth-card" aria-labelledby="auth-title">
      <CardBody>
        <header className="auth-card__intro">
          <h1 id="auth-title">{title}</h1>
          <p>{description}</p>
        </header>
        <form className="auth-form" onSubmit={(event) => {
          event.preventDefault()
          setSubmitted(true)
        }}>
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
          {mode === 'login' && <Link className="auth-form__recovery" to={paths.forgotPassword} state={state}>Forgot password?</Link>}
          <Button type="submit">{submit}</Button>
          <p className="auth-form__notice" role="status">
            {submitted ? 'Authentication is pending. This form did not send your details.' : ''}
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
