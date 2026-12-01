import { Link } from 'react-router-dom'

export function Brand({ stacked = false }: { stacked?: boolean }) {
  return (
    <Link to="/" className={`ui-brand${stacked ? ' ui-brand--stacked' : ''}`} aria-label="LMS home">
      LMS
    </Link>
  )
}
