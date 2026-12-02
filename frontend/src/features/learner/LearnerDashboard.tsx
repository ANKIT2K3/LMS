import { paths } from '@/app/paths'
import { Badge, ButtonLink, Card, CardBody, CardHeader } from '@/components/ui'
import { useAuth } from '@/features/auth/AuthContext'
import { useNavigate } from 'react-router-dom'
import './learner.css'

export function LearnerDashboard() {
  const { user } = useAuth()

  return (
    <div className="workspace-stack">
      <header className="workspace-intro">
        <h1>Welcome back, {user?.name.split(' ')[0]}</h1>
        <p>Find your courses and keep track of what you’ve completed.</p>
      </header>
      <section className="workspace-highlight" aria-labelledby="continue-learning">
        <div>
          <p className="workspace-highlight__label">Sample course</p>
          <h2 id="continue-learning">Java Basics</h2>
          <p>Core Java classroom course</p>
        </div>
        <ButtonLink to="my-learning">My learning</ButtonLink>
      </section>
      <LearnerProgress />
    </div>
  )
}

function LearnerProgress() {
  return (
    <Card>
      <CardHeader title="Learning progress" action={<Badge>Sample data</Badge>} />
      <CardBody className="learner-progress">
        <div><strong>Java Basics</strong><span>2 of 5 lessons complete</span></div>
        <progress value={2} max={5} aria-label="Java Basics lessons complete" />
      </CardBody>
    </Card>
  )
}

export function LearnerCatalogPage() {
  const navigate = useNavigate()

  return (
    <div className="workspace-stack">
      <header className="workspace-intro"><h1>Course catalog</h1><p>Browse courses and training sessions.</p></header>
      <Card style={{ cursor: 'pointer' }} onClick={() => navigate(`${paths.learner}/catalog/java-basics`)}>
        <CardHeader title="Java Basics" action={<Badge>Sample course</Badge>} />
        <CardBody><p>Practice core Java concepts in an instructor-led course.</p></CardBody>
      </Card>
    </div>
  )
}

export function LearnerLearningPage() {
  return (
    <div className="workspace-stack">
      <header className="workspace-intro"><h1>My learning</h1><p>See your courses and track lesson progress.</p></header>
      <LearnerProgress />
      <div><ButtonLink to={`${paths.learner}/catalog`} variant="ghost">Browse catalog</ButtonLink></div>
    </div>
  )
}
