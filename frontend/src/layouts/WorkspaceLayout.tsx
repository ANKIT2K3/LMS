import { useId, useState } from 'react'
import { LogOut, Menu, X } from 'lucide-react'
import { Link, matchPath, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { paths } from '@/app/paths'
import type { Role } from '@/app/paths'
import { Button, Navbar, Sidebar } from '@/components/ui'
import type { SidebarLink } from '@/components/ui'
import { useAuth } from '@/features/auth/AuthContext'
import './layouts.css'

export type WorkspaceLayoutProps = { links: SidebarLink[] }

export function WorkspaceLayout({
  label, links, profilePath, navbarTitle,
}: WorkspaceLayoutProps & { label: string; profilePath?: string; navbarTitle?: string }) {
  const { user, switchRole, signOut } = useAuth()
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const sidebarId = useId()
  const [menuOpen, setMenuOpen] = useState(false)
  const [switching, setSwitching] = useState(false)
  const [switchError, setSwitchError] = useState('')
  const active = links.find(({ to, end }) => matchPath({ path: to, end: end ?? false }, pathname))
  const initials = user?.name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase()
  const isProfile = !!profilePath && !!matchPath({ path: profilePath, end: true }, pathname)
  async function selectRole(role: Role) {
    setSwitchError('')
    setSwitching(true)
    try {
      if (await switchRole(role)) {
        setMenuOpen(false)
        void navigate(`${paths[role]}/profile`, { replace: true })
      }
    } catch {
      setSwitchError('Could not switch profiles. Try again.')
    } finally {
      setSwitching(false)
    }
  }

  const userDetails = user && <>
    <span className="workspace-user__avatar" aria-hidden="true">{initials}</span>
    <div><strong>{user.name}</strong><p>{label}</p></div>
  </>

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
          <span className="workspace-navbar__title">{navbarTitle ?? (isProfile ? 'Profile' : active?.label ?? label)}</span>
        </>}
        actions={<>
          {user?.availableRoles?.includes('trainer') && user.availableRoles.includes('learner') && (
            <div className="workspace-role">
              <div className="workspace-role__options" role="group" aria-label="Switch profile" aria-busy={switching}>
                {(['trainer', 'learner'] as const).map((role) => (
                  <button type="button" key={role} aria-pressed={user.role === role} disabled={switching}
                    onClick={() => { if (role !== user.role) void selectRole(role) }}>
                    {role === 'trainer' ? 'Trainer' : 'Learner'}
                  </button>
                ))}
              </div>
              {switchError && <p role="alert">{switchError}</p>}
            </div>
          )}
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
        footer={user && (
          profilePath ? (
            <Link
              to={profilePath}
              className="workspace-user workspace-user--link"
              aria-label={`Open your ${label.toLowerCase()} profile`}
              aria-current={isProfile ? 'page' : undefined}
              onClick={() => setMenuOpen(false)}
            >{userDetails}</Link>
          ) : <div className="workspace-user">{userDetails}</div>
        )}
      />
      <main className="workspace-view" id="main-content" tabIndex={-1}><Outlet /></main>
    </div>
  )
}
