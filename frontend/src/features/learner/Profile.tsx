import { Mail, UserRound } from 'lucide-react'
import { Card, CardBody } from '@/components/ui'
import { useAuth } from '@/features/auth/AuthContext'
import './profile.css'

export function Profile() {
  const { user } = useAuth()
  if (!user) return null

  return (
    <Card className="learner-profile" aria-labelledby="profile-name">
      <header className="learner-profile__banner">
        <span className="learner-profile__avatar" aria-hidden="true"><UserRound size={36} /></span>
        <div>
          <h1 id="profile-name">{user.name}</h1>
          <p>Learner</p>
        </div>
      </header>
      <CardBody>
        <dl className="learner-profile__details">
          <div>
            <dt><Mail size={18} aria-hidden="true" /> Email address</dt>
            <dd>{user.email ?? user.id}</dd>
          </div>
        </dl>
      </CardBody>
    </Card>
  )
}
