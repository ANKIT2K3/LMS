import { useId, useState } from 'react'
import type { ReactNode } from 'react'
import { LogOut, Menu, X } from 'lucide-react'
import { matchPath, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { paths } from '@/app/paths'
import { Button, Navbar, Sidebar } from '@/components/ui'
import type { SidebarLink } from '@/components/ui'
import { useAuth } from '@/features/auth/AuthContext'
import './layouts.css'

export type WorkspaceLayoutProps = {
  links: SidebarLink[]
  preview?: ReactNode
  /** When set, the user block at the bottom of the sidebar links to this profile page. */
  profilePath?: string
}

export function WorkspaceLayout({
  label, links, preview, profilePath,
}: WorkspaceLayoutProps & { label: string }) {
  const { user, signOut } = useAuth()
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const sidebarId = useId()
  const [menuOpen, setMenuOpen] = useState(false)
  const active = links.find(({ to, end }) => matchPath({ path: to, end: end ?? false }, pathname))
  const onProfile = profilePath ? matchPath({ path: profilePath, end: true }, pathname) : null
  const initials = user?.name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase()

  return (
    <div className="workspace-shell">
      <a href="#main-content" className="skip-link">Skip to content</a>
      <Navbar
        className="workspace-navbar"
        leading={<>
          <Button
            className="workspace-navbar__menu"
            size="icon"
            variant="ghost"
            aria-label={menuOpen ? 'Close navigation' : 'Open navigation'}
            aria-expanded={menuOpen}
            aria-controls={sidebarId}
            onClick={() => setMenuOpen(!menuOpen)}
          >
            {menuOpen ? <X size={20} /> : <Menu size={20} />}
          </Button>
          <span className="workspace-navbar__title">{onProfile ? 'My profile' : active?.label ?? label}</span>
        </>}
        actions={<>
          {preview}
          <Button variant="ghost" size="icon" aria-label="Sign out" title="Sign out" onClick={() => {
            signOut()
            void navigate(paths.login, { replace: true })
          }}>
            <LogOut size={17} />
          </Button>
        </>}
      />
      <Sidebar
        id={sidebarId}
        expanded={menuOpen}
        label={label}
        links={links}
        onNavigate={() => setMenuOpen(false)}
        footer={user && (profilePath
          ? (
            <NavLink to={profilePath} className="workspace-user workspace-user--link" aria-label={`Open profile: ${user.name}`} onClick={() => setMenuOpen(false)}>
              <span className="workspace-user__avatar" aria-hidden="true">{initials}</span>
              <div><strong>{user.name}</strong><p>{label}</p></div>
            </NavLink>
          )
          : (
            <div className="workspace-user">
              <span className="workspace-user__avatar" aria-hidden="true">{initials}</span>
              <div><strong>{user.name}</strong><p>{label}</p></div>
            </div>
          ))}
      />
      <main className="workspace-view" id="main-content" tabIndex={-1}><Outlet /></main>
    </div>
  )
}
