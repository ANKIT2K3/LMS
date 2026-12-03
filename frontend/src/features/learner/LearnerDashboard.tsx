import { paths } from '@/app/paths'
import { BookOpen, CalendarDays, CheckCircle2, Clock3, MapPin, Monitor, Plus } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { Badge, ButtonLink, Card, CardBody, CardHeader, ProgressRing, TrendChart } from '@/components/ui'
import { useAuth } from '@/features/auth/AuthContext'
import { useNavigate } from 'react-router-dom'
//import './learner.css'
import './dashboard.css'

const monthlyProgress = [
  { label: 'May', value: 22 },
  { label: 'Jun', value: 43 },
  { label: 'Jul', value: 46 },
  { label: 'Aug', value: 57 },
  { label: 'Sep', value: 64 },
  { label: 'Oct', value: 76 },
  { label: 'Nov', value: 91 },
  { label: 'Dec', value: 88 },
]

const learningStats: ReadonlyArray<{
  label: string
  value: string
  note: string
  icon: LucideIcon
}> = [
  { label: 'Completed', value: '18', note: '4 this quarter', icon: CheckCircle2 },
  { label: 'Learning hours', value: '94', note: '12 this month', icon: Clock3 },
]

const courseCompletion = { completed: 18, pending: 2 }
const assignedCourseCount = courseCompletion.completed + courseCompletion.pending

const assignedCourses = [
  { name: 'Anti-Bribery (mandatory)', due: 'Due in 2 days', completion: 35 },
  { name: 'Security Awareness', due: 'Due Dec 8', completion: 60 },
]

const featuredSession = {
  name: 'Design Thinking Workshop',
  course: 'Design Thinking Fundamentals',
  date: 'Dec 4 · 10:00 AM',
  location: 'Room B4',
  format: 'In person',
  icon: MapPin,
}

const upcomingSessions = [
  featuredSession,
  { name: 'Secure Coding Q&A', date: 'Dec 8 · 2:00 PM', location: 'Online', format: 'Virtual', icon: Monitor },
  { name: 'Spring Boot: Live Lab', date: 'Dec 12 · 11:30 AM', location: 'Room A2', format: 'In person', icon: MapPin },
]

export function LearnerDashboard() {
  const { user } = useAuth()
  const firstName = user?.name.trim().split(/\s+/)[0] || 'Learner'

  return (
    <div className="workspace-stack learner-dashboard">
      <header className="learner-dashboard__intro">
        <div className="workspace-intro">
          <h1>{getGreeting()}, {firstName}</h1>
          <p>You’re on a 7-day streak. Keep up your learning momentum.</p>
        </div>
        <ButtonLink to="catalog" size="small"><Plus size={15} aria-hidden="true" />Browse catalog</ButtonLink>
      </header>
      <section className="workspace-highlight learner-dashboard__hero" aria-labelledby="next-session">
        <div className="learner-dashboard__hero-heading">
          <p className="workspace-highlight__label">Next Session</p>
          <Badge tone="neutral" className="learner-dashboard__streak">7-day streak</Badge>
        </div>
        <div className="learner-dashboard__hero-content">
          <div className="learner-dashboard__hero-copy">
            <h2 id="next-session">{featuredSession.name}</h2>
            <p>{featuredSession.course}</p>
          </div>
          <div className="learner-dashboard__hero-session">
            <span className="learner-dashboard__hero-icon" aria-hidden="true"><CalendarDays size={18} /></span>
            <div className="learner-dashboard__hero-details">
              <strong>{featuredSession.date}</strong>
              <span>{featuredSession.location} · {featuredSession.format}</span>
            </div>
          </div>
        </div>
      </section>
      <section className="learner-dashboard__stats" aria-label="Learning summary">
        {learningStats.map(({ label, value, note, icon: Icon }) => (
          <Card className="learner-dashboard__stat" key={label}>
            <CardBody>
              <span className="learner-dashboard__stat-icon"><Icon size={17} aria-hidden="true" /></span>
              <p>{label}</p>
              <strong>{value}</strong>
              <span className="learner-dashboard__stat-note">{note}</span>
            </CardBody>
          </Card>
        ))}
      </section>
      <section className="learner-dashboard__grid" aria-label="Learning analytics">
        <Card>
          <CardHeader title="Your progress" action={<span className="learner-dashboard__muted">Last 8 months</span>} />
          <CardBody className="learner-dashboard__chart-body">
            <TrendChart data={monthlyProgress} label="Learning progress increased from May through December" maxValue={100} />
          </CardBody>
        </Card>
        <Card>
          <CardHeader title="Course completion" />
          <CardBody className="learner-dashboard__completion">
            <ProgressRing value={courseCompletion.completed} max={assignedCourseCount} label="Courses completed" size={112} />
            <div className="learner-dashboard__completion-stats">
              <CourseCount icon={BookOpen} label="Assigned" value={`${assignedCourseCount} courses`} />
              <CourseCount icon={CheckCircle2} label="Completed" value={`${courseCompletion.completed} courses`} />
              <CourseCount icon={Clock3} label="Pending" value={`${courseCompletion.pending} courses`} />
            </div>
          </CardBody>
        </Card>
      </section>
      <section className="learner-dashboard__grid learner-dashboard__grid--lists" aria-label="Courses and sessions">
        <Card>
          <CardHeader title="Assigned courses" action={<ButtonLink to="my-learning" variant="ghost" size="small">My learning</ButtonLink>} />
          <CardBody className="learner-dashboard__course-list">
            {assignedCourses.map((course) => <AssignedCourse key={course.name} {...course} />)}
          </CardBody>
        </Card>
        <Card>
          <CardHeader title="Upcoming sessions" />
          <CardBody className="learner-dashboard__session-list">
            {upcomingSessions.map((session) => <UpcomingSession key={session.name} {...session} />)}
          </CardBody>
        </Card>
      </section>
    </div>
  )
}

function getGreeting() {
  const hour = new Date().getHours()
  if (hour < 12) return 'Good morning'
  if (hour < 18) return 'Good afternoon'
  return 'Good evening'
}

function CourseCount({ icon: Icon, label, value }: { icon: LucideIcon; label: string; value: string }) {
  return (
    <div className="learner-dashboard__course-count">
      <span><Icon size={17} aria-hidden="true" /></span>
      <div><strong>{label}</strong><p>{value}</p></div>
    </div>
  )
}

function AssignedCourse({ name, due, completion }: { name: string; due: string; completion: number }) {
  return (
    <article className="learner-dashboard__course">
      <div className="learner-dashboard__course-info">
        <span className="learner-dashboard__course-icon"><BookOpen size={17} aria-hidden="true" /></span>
        <div><h3>{name}</h3><p>{due}</p></div>
        <strong className="learner-dashboard__course-percent">{completion}%</strong>
      </div>
      <progress className="ui-progress" value={completion} max={100} aria-label={`${name}: ${completion}% complete`} />
    </article>
  )
}

function UpcomingSession({
  name, date, location, format, icon: Icon,
}: {
  name: string
  date: string
  location: string
  format: string
  icon: LucideIcon
}) {
  return (
    <article className="learner-dashboard__session">
      <span className="learner-dashboard__session-icon"><Icon size={17} aria-hidden="true" /></span>
      <div className="learner-dashboard__session-details">
        <h3>{name}</h3>
        <p><CalendarDays size={13} aria-hidden="true" />{date}<span aria-hidden="true">·</span><span>{location}</span></p>
      </div>
      <Badge tone={format === 'Virtual' ? 'neutral' : 'success'}>{format}</Badge>
    </article>
  )
}

// function LearnerProgress() {
//   return (
//     <Card>
//       <CardHeader title="Learning progress" action={<Badge>Sample data</Badge>} />
//       <CardBody className="learner-progress">
//         <div><strong>Java Basics</strong><span>2 of 5 lessons complete</span></div>
//         <progress className="ui-progress" value={2} max={5} aria-label="Java Basics lessons complete" />
//       </CardBody>
//     </Card>
//   )
// }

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

// export function LearnerLearningPage() {
//   return (
//     <div className="workspace-stack">
//       <header className="workspace-intro"><h1>My learning</h1><p>See your courses and track lesson progress.</p></header>
//       <LearnerProgress />
//       <div><ButtonLink to={`${paths.learner}/catalog`} variant="ghost">Browse catalog</ButtonLink></div>
//     </div>
//   )
// }
