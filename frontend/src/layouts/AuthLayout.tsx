import { Outlet } from 'react-router-dom'
import './layouts.css'

export function AuthLayout() {
  return (
    <div className="auth-shell auth-shell--experience">
      <a href="#main-content" className="skip-link">Skip to content</a>
      <Outlet />
    </div>
  )
}
