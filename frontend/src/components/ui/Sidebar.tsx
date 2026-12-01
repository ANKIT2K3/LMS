import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import { NavLink } from 'react-router-dom'
import { Brand } from './Brand'

export type SidebarLink = { to: string; label: string; icon: LucideIcon; end?: boolean }

type SidebarProps = {
  id: string
  expanded: boolean
  label: string
  links: SidebarLink[]
  onNavigate: () => void
  footer?: ReactNode
}

export function Sidebar({ id, expanded, label, links, onNavigate, footer }: SidebarProps) {
  return (
    <aside className="ui-sidebar" id={id} data-expanded={expanded}>
      <Brand stacked />
      <nav aria-label={label} className="ui-sidebar__nav">
        <p className="ui-sidebar__label">{label}</p>
        {links.map(({ to, label: linkLabel, icon: Icon, end }) => (
          <NavLink key={to} to={to} end={end} className="ui-sidebar__link" onClick={onNavigate}>
            <Icon size={18} aria-hidden="true" />{linkLabel}
          </NavLink>
        ))}
      </nav>
      {footer && <div className="ui-sidebar__footer">{footer}</div>}
    </aside>
  )
}
