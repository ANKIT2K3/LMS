import type { ReactNode } from 'react'

type NavbarProps = {
  leading: ReactNode
  navigation?: ReactNode
  actions?: ReactNode
  className?: string
}

export function Navbar({ leading, navigation, actions, className = '' }: NavbarProps) {
  return (
    <header className={`ui-navbar ${className}`.trim()}>
      <div className="ui-navbar__inner">
        <div className="ui-navbar__leading">{leading}</div>
        {navigation}
        {actions && <div className="ui-navbar__actions">{actions}</div>}
      </div>
    </header>
  )
}
