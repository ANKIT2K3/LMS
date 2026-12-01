import type { ReactNode } from 'react'
import { Outlet } from 'react-router-dom'
import { Brand, Navbar } from '@/components/ui'
import './layouts.css'

export function AuthLayout({ preview }: { preview?: ReactNode }) {
  return (
    <div className="auth-shell">
      <a href="#main-content" className="skip-link">Skip to content</a>
      <Navbar
        className="auth-navbar"
        leading={<Brand />}
        actions={preview}
      />
      <main className="auth-shell__main" id="main-content" tabIndex={-1}><Outlet /></main>
    </div>
  )
}
