import { paths, roleHome } from '@/app/paths'
import { ButtonLink, Card, CardBody } from '@/components/ui'
import { useAuth } from '@/features/auth/AuthContext'

export function NotFoundPage() {
  const { user } = useAuth()

  return (
    <Card>
      <CardBody className="not-found">
        <h1>Page not found</h1>
        <p>Check the address or use the link below.</p>
        <ButtonLink to={user ? roleHome(user.role) : paths.login}>
          {user ? 'Back to dashboard' : 'Back to log in'}
        </ButtonLink>
      </CardBody>
    </Card>
  )
}
