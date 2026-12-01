import { useId } from 'react'
import { ChevronDown } from 'lucide-react'
import { useLocation, useNavigate } from 'react-router-dom'
import { paths, postLoginPath } from '@/app/paths'
import { useAuth } from './AuthContext'

export function DevRoleSwitcher() {
  const { user, isPreview, setPreviewRole } = useAuth()
  const navigate = useNavigate()
  const { state } = useLocation()
  const selectId = useId()

  if (user && !isPreview) return null

  return (
    <div className="dev-role">
      <label htmlFor={selectId}>Preview as</label>
      <div className="dev-role__select">
        <select id={selectId} value={user?.role ?? 'guest'} onChange={(event) => {
          const role = event.target.value
          if (role === 'trainer' || role === 'learner') {
            setPreviewRole(role)
            void navigate(postLoginPath(role, state?.returnTo), { replace: true })
          } else {
            setPreviewRole(null)
            void navigate(paths.login, { replace: true })
          }
        }}>
          <option value="guest">Guest</option>
          <option value="trainer">Trainer</option>
          <option value="learner">Learner</option>
        </select>
        <ChevronDown aria-hidden="true" size={14} />
      </div>
    </div>
  )
}
