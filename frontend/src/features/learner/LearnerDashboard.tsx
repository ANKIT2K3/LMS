import { useEffect, useState } from 'react'
import { paths } from '@/app/paths'
import { BookOpen, CalendarDays, CheckCircle2, Clock3, MapPin, Monitor, Plus } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { Badge, ButtonLink, Card, CardBody, CardHeader, ProgressRing, TrendChart } from '@/components/ui'
import { useAuth } from '@/features/auth/AuthContext'
import { useNavigate } from 'react-router-dom'
import { api } from '@/services/api'

import './dashboard.css'

// ── API types ─────────────────────────────────────────────────────────

interface ApiUpcomingSession {
  sessionId: number
  courseId: number
  courseTitle: string
  sessionTitle: string
  venue: string | null
  startAt: string
  endAt: string
  capacity: number
}

interface ApiDashboard {
  totalRegisteredCourses: number
  totalLearningHours: number
  upcomingSessions: ApiUpcomingSession[]
}

interface ApiCourse {
  id: number
  title: string
  startDate: string
  endDate: string
  durationHours: number
  progressStatus: 'NOT_STARTED' | 'IN_PROGRESS' | 'COMPLETED'
  trainingMode: 'ONLINE' | 'OFFLINE'
}

// ── Static chart data (no API for this yet) ───────────────────────────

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

// ── Helpers ───────────────────────────────────────────────────────────

function getGreeting() {
  const hour = new Date().getHours()
  if (hour < 12) return 'Good morning'
  if (hour < 18) return 'Good afternoon'
  return 'Good evening'
}

function formatSessionDate(isoUtc: string): string {
  const d = new Date(isoUtc)
  if (Number.isNaN(d.getTime())) return '—'
  const dateLabel = new Intl.DateTimeFormat('en-US', { day: 'numeric', month: 'short' }).format(d)
  const timeLabel = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', hour12: true }).format(d)
  return `${dateLabel} · ${timeLabel}`
}

function formatCourseDate(dateStr: string): string {
  const d = new Date(dateStr)
  if (Number.isNaN(d.getTime())) return dateStr
  return new Intl.DateTimeFormat('en-US', { day: 'numeric', month: 'short', year: 'numeric' }).format(d)
}

/** Map progressStatus to a rough completion % for the progress bar */
function progressPct(status: ApiCourse['progressStatus']): number {
  if (status === 'COMPLETED') return 100
  if (status === 'IN_PROGRESS') return 50
  return 0
}

// ── Main component ────────────────────────────────────────────────────

export function LearnerDashboard() {
  const { user } = useAuth()
  const firstName = user?.name.trim().split(/\s+/)[0] || 'Learner'

  const [dashboard, setDashboard] = useState<ApiDashboard | null>(null)
  const [courses, setCourses] = useState<ApiCourse[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller

    Promise.allSettled([
      api.get<{ message: string; data: ApiDashboard }>('/learner/dashboard', { signal }),
      api.get<{ message: string; data: ApiCourse[] }>('/learner/my-courses', { signal }),
    ]).then(([dashRes, coursesRes]) => {
      if (dashRes.status === 'fulfilled') setDashboard(dashRes.value.data.data)
      if (coursesRes.status === 'fulfilled') setCourses(coursesRes.value.data.data)
      setLoading(false)
    })

    return () => controller.abort()
  }, [])

  // Derive stats from API data
  const totalCourses = dashboard?.totalRegisteredCourses ?? 0
  const totalHours = dashboard?.totalLearningHours ?? 0
  const completedCount = courses.filter(c => c.progressStatus === 'COMPLETED').length
  const pendingCount = totalCourses - completedCount

  const upcomingSessions = dashboard?.upcomingSessions ?? []
  const nextSession = upcomingSessions[0] ?? null

  return (
    <div className="workspace-stack learner-dashboard">
      {/* ── Header ── */}
      <header className="learner-dashboard__intro">
        <div className="workspace-intro">
          <h1>{getGreeting()}, {firstName}</h1>
          <p>Keep up your learning momentum.</p>
        </div>
        <ButtonLink to="catalog" size="small"><Plus size={15} aria-hidden="true" />Browse catalog</ButtonLink>
      </header>

      {/* ── Hero: next session ── */}
      <section className="workspace-highlight learner-dashboard__hero" aria-labelledby="next-session">
        <div className="learner-dashboard__hero-heading">
          <p className="workspace-highlight__label">Next Session</p>
        </div>
        <div className="learner-dashboard__hero-content">
          {loading ? (
            <p style={{ color: 'var(--color-hero-text)', fontSize: 'var(--text-control)' }}>Loading…</p>
          ) : nextSession ? (
            <>
              <div className="learner-dashboard__hero-copy">
                <h2 id="next-session">{nextSession.sessionTitle}</h2>
                <p>{nextSession.courseTitle}</p>
              </div>
              <div className="learner-dashboard__hero-session">
                <span className="learner-dashboard__hero-icon" aria-hidden="true"><CalendarDays size={18} /></span>
                <div className="learner-dashboard__hero-details">
                  <strong>{formatSessionDate(nextSession.startAt)}</strong>
                  <span>{nextSession.venue ?? 'Online'} · {nextSession.venue ? 'In person' : 'Virtual'}</span>
                </div>
              </div>
            </>
          ) : (
            <p id="next-session" style={{ color: 'var(--color-hero-text)', fontSize: 'var(--text-control)' }}>
              No upcoming sessions
            </p>
          )}
        </div>
      </section>

      {/* ── Stats ── */}
      <section className="learner-dashboard__stats" aria-label="Learning summary">
        <Card className="learner-dashboard__stat">
          <CardBody>
            <span className="learner-dashboard__stat-icon"><BookOpen size={17} aria-hidden="true" /></span>
            <p>Enrolled courses</p>
            <strong>{loading ? '—' : totalCourses}</strong>
            <span className="learner-dashboard__stat-note">{loading ? '' : `${completedCount} completed`}</span>
          </CardBody>
        </Card>
        <Card className="learner-dashboard__stat">
          <CardBody>
            <span className="learner-dashboard__stat-icon"><Clock3 size={17} aria-hidden="true" /></span>
            <p>Learning hours</p>
            <strong>{loading ? '—' : totalHours}</strong>
            <span className="learner-dashboard__stat-note">total assigned</span>
          </CardBody>
        </Card>
      </section>

      {/* ── Analytics ── */}
      <section className="learner-dashboard__grid" aria-label="Learning analytics">
        <Card>
          <CardHeader title="Your progress" action={<span className="learner-dashboard__muted">Last 8 months</span>} />
          <CardBody className="learner-dashboard__chart-body">
            <TrendChart data={monthlyProgress} label="Learning progress over last 8 months" maxValue={100} />
          </CardBody>
        </Card>
        <Card>
          <CardHeader title="Course completion" />
          <CardBody className="learner-dashboard__completion">
            <ProgressRing
              value={completedCount}
              max={totalCourses || 1}
              label="Courses completed"
              size={112}
            />
            <div className="learner-dashboard__completion-stats">
              <CourseCount icon={BookOpen}      label="Assigned"  value={`${totalCourses} courses`} />
              <CourseCount icon={CheckCircle2}  label="Completed" value={`${completedCount} courses`} />
              <CourseCount icon={Clock3}        label="Pending"   value={`${pendingCount} courses`} />
            </div>
          </CardBody>
        </Card>
      </section>

      {/* ── Assigned courses + Upcoming sessions ── */}
      <section className="learner-dashboard__grid learner-dashboard__grid--lists" aria-label="Courses and sessions">
        <Card>
          <CardHeader
            title="Assigned courses"
            action={<ButtonLink to="my-learning" variant="ghost" size="small">My learning</ButtonLink>}
          />
          <CardBody className="learner-dashboard__course-list">
            <div className="learner-dashboard__scrollable">
              {loading ? (
                <p className="learner-dashboard__list-empty">Loading…</p>
              ) : courses.length === 0 ? (
                <p className="learner-dashboard__list-empty">No courses enrolled yet.</p>
              ) : (
                courses.map((course) => (
                  <AssignedCourse
                    key={course.id}
                    name={course.title}
                    due={`Ends ${formatCourseDate(course.endDate)}`}
                    completion={progressPct(course.progressStatus)}
                  />
                ))
              )}
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Upcoming sessions" />
          <CardBody className="learner-dashboard__session-list">
            <div className="learner-dashboard__scrollable">
              {loading ? (
                <p className="learner-dashboard__list-empty">Loading…</p>
              ) : upcomingSessions.length === 0 ? (
                <p className="learner-dashboard__list-empty">No upcoming sessions.</p>
              ) : (
                upcomingSessions.map((session) => {
                  const isVirtual = !session.venue
                  return (
                    <UpcomingSession
                      key={session.sessionId}
                      name={session.sessionTitle}
                      date={formatSessionDate(session.startAt)}
                      location={session.venue ?? 'Online'}
                      format={isVirtual ? 'Virtual' : 'In person'}
                      icon={isVirtual ? Monitor : MapPin}
                    />
                  )
                })
              )}
            </div>
          </CardBody>
        </Card>
      </section>
    </div>
  )
}

// ── Sub-components ────────────────────────────────────────────────────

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
        <p>
          <CalendarDays size={13} aria-hidden="true" />
          {date}
          <span aria-hidden="true">·</span>
          <span>{location}</span>
        </p>
      </div>
      <Badge tone={format === 'Virtual' ? 'neutral' : 'success'}>{format}</Badge>
    </article>
  )
}

// ── LearnerCatalogPage (kept here, unrelated to dashboard data) ───────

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
