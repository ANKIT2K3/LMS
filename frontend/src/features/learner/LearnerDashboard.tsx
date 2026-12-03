import { useEffect, useState } from 'react'
import { paths } from '@/app/paths'
import { BookOpen, CalendarDays, CheckCircle2, Clock3, MapPin, Monitor, Plus } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { Badge, ButtonLink, Card, CardBody, CardHeader, ProgressRing, TrendChart } from '@/components/ui'
import { useAuth } from '@/features/auth/AuthContext'
import { useNavigate } from 'react-router-dom'
import { api } from '@/services/api'
import './learner.css'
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

interface DashboardSession {
  sessionId: number
  sessionTitle: string
  courseTitle: string
  venue: string | null
  startAt: string
  endAt: string
  capacity: number
}

interface DashboardCourse {
  courseId: number
  title: string
  description: string
  trainingMode: string
  startDate: string
  endDate: string
  durationHours: number
  status: string
  progressStatus: string
}

interface DashboardData {
  totalRegisteredCourses: number
  totalLearningHours: number
  upcomingSessions: DashboardSession[]
}

interface EnrolledCourse {
  enrollmentId: number
  enrolledAt: string
  courseId: number
  title: string
  description: string
  trainingMode: string
  startDate: string
  endDate: string
  durationHours: number
  status: string
  progressStatus: string
}

function fmtSessionDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-IN', {
    month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
  })
}

export function LearnerDashboard() {
  const { user } = useAuth()
  const firstName = user?.name.trim().split(/\s+/)[0] || 'Learner'

  const [dashboard, setDashboard] = useState<DashboardData | null>(null)
  const [enrolledCourses, setEnrolledCourses] = useState<EnrolledCourse[]>([])

  useEffect(() => {
    Promise.all([
      api.get<{ data: DashboardData }>('/learner/dashboard'),
      api.get<{ data: EnrolledCourse[] }>('/learner/my-courses'),
    ]).then(([dashRes, coursesRes]) => {
      setDashboard(dashRes.data.data)
      setEnrolledCourses(coursesRes.data.data)
    }).catch(() => {})
  }, [])

  const totalCourses = dashboard?.totalRegisteredCourses ?? 0
  const totalHours = dashboard?.totalLearningHours ?? 0
  const upcomingSessions = dashboard?.upcomingSessions ?? []
  const nextSession = upcomingSessions[0] ?? null

  const learningStats = [
    { label: 'Registered courses', value: String(totalCourses), note: 'all time', icon: CheckCircle2 },
    { label: 'Learning hours', value: String(totalHours), note: 'total enrolled', icon: Clock3 },
  ]

  return (
    <div className="workspace-stack learner-dashboard">
      <header className="learner-dashboard__intro">
        <div className="workspace-intro">
          <h1>{getGreeting()}, {firstName}</h1>
          <p>Keep up your learning momentum.</p>
        </div>
        <ButtonLink to="catalog" size="small"><Plus size={15} aria-hidden="true" />Browse catalog</ButtonLink>
      </header>

      {/* Hero — next upcoming session */}
      <section className="workspace-highlight learner-dashboard__hero" aria-labelledby="next-session">
        <div className="learner-dashboard__hero-heading">
          <p className="workspace-highlight__label">Next Session</p>
        </div>
        <div className="learner-dashboard__hero-content">
          <div className="learner-dashboard__hero-copy">
            {nextSession ? (
              <>
                <h2 id="next-session">{nextSession.sessionTitle}</h2>
                <p>{nextSession.courseTitle}</p>
              </>
            ) : (
              <h2 id="next-session">No upcoming sessions</h2>
            )}
          </div>
          {nextSession && (
            <div className="learner-dashboard__hero-session">
              <span className="learner-dashboard__hero-icon" aria-hidden="true"><CalendarDays size={18} /></span>
              <div className="learner-dashboard__hero-details">
                <strong>{fmtSessionDate(nextSession.startAt)}</strong>
                <span>{nextSession.venue ?? 'Online'} · {nextSession.venue ? 'In person' : 'Virtual'}</span>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Stats */}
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

      {/* Progress chart + completion ring */}
      <section className="learner-dashboard__grid" aria-label="Learning analytics">
        <Card>
          <CardHeader title="Your progress" action={<span className="learner-dashboard__muted">Last 8 months</span>} />
          <CardBody className="learner-dashboard__chart-body">
            <TrendChart data={monthlyProgress} label="Learning progress over time" maxValue={100} />
          </CardBody>
        </Card>
        <Card>
          <CardHeader title="Course completion" />
          <CardBody className="learner-dashboard__completion">
            <ProgressRing
              value={enrolledCourses.filter(c => c.progressStatus === 'COMPLETED').length}
              max={Math.max(totalCourses, 1)}
              label="Courses completed"
              size={112}
            />
            <div className="learner-dashboard__completion-stats">
              <CourseCount icon={BookOpen}      label="Registered" value={`${totalCourses} courses`} />
              <CourseCount icon={CheckCircle2}  label="Completed"  value={`${enrolledCourses.filter(c => c.progressStatus === 'COMPLETED').length} courses`} />
              <CourseCount icon={Clock3}        label="In progress" value={`${enrolledCourses.filter(c => c.progressStatus === 'IN_PROGRESS').length} courses`} />
            </div>
          </CardBody>
        </Card>
      </section>

      {/* Assigned courses + Upcoming sessions */}
      <section className="learner-dashboard__grid learner-dashboard__grid--lists" aria-label="Courses and sessions">
        <Card>
          <CardHeader title="Registered courses" action={<ButtonLink to="my-learning" variant="ghost" size="small">My learning</ButtonLink>} />
          <CardBody className="learner-dashboard__course-list learner-dashboard__scrollable">
            {enrolledCourses.length === 0
              ? <p style={{ color: 'var(--color-text-secondary)', fontSize: 'var(--text-control)' }}>No courses enrolled yet.</p>
              : enrolledCourses.map(course => (
                <AssignedCourse
                  key={course.courseId}
                  name={course.title}
                  due={`${course.startDate} → ${course.endDate}`}
                  progressStatus={course.progressStatus}
                  courseId={course.courseId}
                />
              ))
            }
          </CardBody>
        </Card>
        <Card>
          <CardHeader title="Upcoming sessions" />
          <CardBody className="learner-dashboard__session-list learner-dashboard__scrollable">
            {upcomingSessions.length === 0
              ? <p style={{ color: 'var(--color-text-secondary)', fontSize: 'var(--text-control)' }}>No upcoming sessions.</p>
              : upcomingSessions.map(session => (
                <UpcomingSession
                  key={session.sessionId}
                  name={session.sessionTitle}
                  date={fmtSessionDate(session.startAt)}
                  location={session.venue ?? 'Online'}
                  format={session.venue ? 'In person' : 'Virtual'}
                  icon={session.venue ? MapPin : Monitor}
                />
              ))
            }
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

function AssignedCourse({ name, due, progressStatus, courseId }: {
  name: string; due: string; progressStatus: string; courseId: number
}) {
  const navigate = useNavigate()
  const pct = progressStatus === 'COMPLETED' ? 100 : progressStatus === 'IN_PROGRESS' ? 50 : 0
  return (
    <article
      className="learner-dashboard__course"
      style={{ cursor: 'pointer' }}
      onClick={() => navigate(`${paths.learner}/catalog/${courseId}`)}
    >
      <div className="learner-dashboard__course-info">
        <span className="learner-dashboard__course-icon"><BookOpen size={17} aria-hidden="true" /></span>
        <div><h3>{name}</h3><p>{due}</p></div>
        <strong className="learner-dashboard__course-percent">{pct}%</strong>
      </div>
      <progress className="ui-progress" value={pct} max={100} aria-label={`${name}: ${pct}% complete`} />
    </article>
  )
}

function UpcomingSession({ name, date, location, format, icon: Icon }: {
  name: string; date: string; location: string; format: string; icon: LucideIcon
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
      <Card style={{ cursor: 'pointer' }} onClick={() => navigate(`${paths.learner}/catalog/1`)}>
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
