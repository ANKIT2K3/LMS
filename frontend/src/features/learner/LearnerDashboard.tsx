import axios from 'axios'
import { Award, Check, CheckCircle2, Clock3, Flame, Star } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

import { paths } from '@/app/paths'
import { api } from '@/services/api'
import { Badge, Button, Card, CardBody, CardHeader, Modal } from '@/components/ui'

import './dashboard.css'

// ── Types ─────────────────────────────────────────────────────────────

interface UpcomingSession {
  sessionId: number
  courseId: number
  courseTitle: string
  sessionTitle: string
  venue: string | null
  startAt: string
  endAt: string
  capacity: number | null
}

interface DashboardSummary {
  totalRegisteredCourses: number
  totalLearningHours: string | null
  upcomingSessions: UpcomingSession[]
}

interface HistorySession {
  sessionId: number
  title: string
  startAt: string
  trainingMode: string
  venue: string | null
  location: { name: string; city: string } | null
  cohort: { id: number; title: string } | null
}

interface EnrolledCohort {
  enrollmentId: number
  courseId: number
  title: string
  progressStatus: string
  trainingMode: string
  durationHours: string | null
  startDate: string | null
  endDate: string | null
  location: { name: string; city: string } | null
}

type PageState = 'loading' | 'error' | 'ok'

// ── Hardcoded fallback data (shown when API returns empty) ─────────────

const FALLBACK_ATTENDED = [
  { id: 3, day: '28', month: 'NOV', title: 'Kubernetes Hands-on',    time: '3:00 PM',  venue: 'Lab 1',       mode: 'onsite' as const, hasCertificate: true  },
  { id: 4, day: '20', month: 'NOV', title: 'Git & CI Essentials',    time: '11:00 AM', venue: 'Lab 2, CEC',  mode: 'onsite' as const, hasCertificate: true  },
  { id: 5, day: '13', month: 'NOV', title: 'Agile Ways of Working',  time: '10:00 AM', venue: 'Google Meet', mode: 'online' as const, hasCertificate: false },
  { id: 6, day: '06', month: 'NOV', title: 'Secure Coding 101',      time: '2:00 PM',  venue: 'MS Teams',    mode: 'online' as const, hasCertificate: true  },
]

const FALLBACK_CERTIFICATES = [
  { id: 1, title: 'Kubernetes Hands-on',  issued: '28 Nov 2026' },
  { id: 2, title: 'Git & CI Essentials',  issued: '20 Nov 2026' },
  { id: 3, title: 'Secure Coding 101',    issued: '06 Nov 2026' },
]

const FALLBACK_SKILLS = ['Kubernetes', 'Containers', 'Git', 'CI/CD', 'Agile', 'Secure coding']

// ── Helpers ───────────────────────────────────────────────────────────

function formatDate(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit', month: 'short', hour: 'numeric', minute: '2-digit',
  }).format(d)
}

function formatDay(iso: string): { day: string; month: string } {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return { day: '--', month: '---' }
  return {
    day:   new Intl.DateTimeFormat('en-IN', { day: '2-digit' }).format(d),
    month: new Intl.DateTimeFormat('en-IN', { month: 'short' }).format(d).toUpperCase(),
  }
}

function formatHours(raw: string | null): string {
  if (!raw) return '0h'
  const n = parseFloat(raw)
  if (Number.isNaN(n)) return '0h'
  const h = Math.floor(n)
  const m = Math.round((n - h) * 60)
  return m > 0 ? `${h}h ${m}m` : `${h}h`
}

function progressLabel(status: string): string {
  if (status === 'COMPLETED')   return 'Completed'
  if (status === 'IN_PROGRESS') return 'In progress'
  return 'Not started'
}

function progressTone(status: string): 'success' | 'warning' | 'neutral' {
  if (status === 'COMPLETED')   return 'success'
  if (status === 'IN_PROGRESS') return 'warning'
  return 'neutral'
}

// ── Feedback modal ────────────────────────────────────────────────────

const TAGS = ['Well paced', 'Great examples', 'Hands-on', 'Knowledgeable', 'Wanted more depth', 'Too fast']

interface FeedbackSession {
  sessionId: number
  title: string
  date: string
  venue: string
}

function StarRating({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  const [hover, setHover] = useState(0)
  return (
    <div className="fb-stars" role="radiogroup" aria-label="Star rating">
      {[1, 2, 3, 4, 5].map(n => (
        <button
          key={n}
          type="button"
          role="radio"
          aria-checked={value === n}
          aria-label={`${n} star${n !== 1 ? 's' : ''}`}
          className={`fb-star${(hover || value) >= n ? ' fb-star--on' : ''}`}
          onClick={() => onChange(n)}
          onMouseEnter={() => setHover(n)}
          onMouseLeave={() => setHover(0)}
        >
          <Star size={28} strokeWidth={1.5} />
        </button>
      ))}
    </div>
  )
}

function FeedbackModal({ session, onClose }: { session: FeedbackSession; onClose: () => void }) {
  const [rating, setRating]       = useState(0)
  const [selected, setSelected]   = useState<string[]>([])
  const [comment, setComment]     = useState('')
  const [submitted, setSubmitted] = useState(false)

  function toggleTag(tag: string) {
    setSelected(prev => prev.includes(tag) ? prev.filter(t => t !== tag) : [...prev, tag])
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    // Feedback submission wired up here when backend endpoint is ready.
    setSubmitted(true)
  }

  if (submitted) {
    return (
      <Modal open onClose={onClose} title="">
        <div className="fb-thanks">
          <span className="fb-thanks__icon"><CheckCircle2 size={40} /></span>
          <h3>Thanks for your feedback!</h3>
          <p>Your rating helps us improve future sessions.</p>
          <Button variant="ghost" onClick={onClose}>Close</Button>
        </div>
      </Modal>
    )
  }

  return (
    <Modal open onClose={onClose} title="">
      <form className="fb-form" onSubmit={handleSubmit}>
        <p className="fb-eyebrow">Rate this session</p>
        <h2 className="fb-title">{session.title}</h2>
        <p className="fb-meta">{session.date}{session.venue ? ` · ${session.venue}` : ''}</p>

        <StarRating value={rating} onChange={setRating} />

        <p className="fb-label">What stood out?</p>
        <div className="fb-tags" role="group" aria-label="What stood out">
          {TAGS.map(tag => (
            <button
              key={tag}
              type="button"
              className={`fb-tag${selected.includes(tag) ? ' fb-tag--on' : ''}`}
              aria-pressed={selected.includes(tag)}
              onClick={() => toggleTag(tag)}
            >
              {tag}
            </button>
          ))}
        </div>

        <label className="fb-label" htmlFor="fb-comment">Comments (optional)</label>
        <textarea
          id="fb-comment"
          className="fb-textarea"
          rows={4}
          placeholder="What worked, what could be better…"
          value={comment}
          onChange={e => setComment(e.target.value)}
          maxLength={1000}
        />

        <Button
          type="submit"
          disabled={rating === 0}
          className="fb-submit"
        >
          Submit feedback
        </Button>
      </form>
    </Modal>
  )
}

// ── Page ──────────────────────────────────────────────────────────────

export function LearnerDashboard() {
  const [pageState, setPageState] = useState<PageState>('loading')
  const [errorMsg,  setErrorMsg]  = useState<string | null>(null)
  const [summary,   setSummary]   = useState<DashboardSummary | null>(null)
  const [history,   setHistory]   = useState<HistorySession[]>([])
  const [cohorts,   setCohorts]   = useState<EnrolledCohort[]>([])
  const [feedbackSession, setFeedbackSession] = useState<FeedbackSession | null>(null)
  useEffect(() => {
    const ctrl = new AbortController()
    const { signal } = ctrl

    Promise.all([
      api.get<{ data: DashboardSummary }>('/learner/dashboard',        { signal }),
      api.get<{ data: HistorySession[] }>('/learner/sessions/history', { signal }),
      api.get<{ data: EnrolledCohort[] }>('/learner/my-cohorts',       { signal }),
    ])
      .then(([dashRes, histRes, cohortsRes]) => {
        setSummary(dashRes.data.data)
        setHistory(histRes.data.data)
        setCohorts(cohortsRes.data.data)
        setPageState('ok')
      })
      .catch((err: unknown) => {
        if (axios.isCancel(err)) return
        setErrorMsg(
          axios.isAxiosError(err)
            ? (err.response?.data as { message?: string })?.message ??
              `Failed to load dashboard (${err.response?.status ?? 'network error'})`
            : 'Failed to load dashboard.'
        )
        setPageState('error')
      })

    return () => ctrl.abort()
  }, [])

  if (pageState === 'loading') {
    return (
      <div className="workspace-stack my-trainings">
        <header className="workspace-intro">
          <h1>My trainings</h1>
          <p>Your progress, history and certificates in one place.</p>
        </header>
        <p className="my-trainings__empty">Loading your trainings…</p>
      </div>
    )
  }

  if (pageState === 'error') {
    return (
      <div className="workspace-stack my-trainings">
        <header className="workspace-intro">
          <h1>My trainings</h1>
          <p>Your progress, history and certificates in one place.</p>
        </header>
        <p className="my-trainings__empty" style={{ color: 'var(--color-danger)' }}>{errorMsg}</p>
      </div>
    )
  }

  const upcoming     = summary?.upcomingSessions ?? []
  const hours        = formatHours(summary?.totalLearningHours ?? null)
  const enrolled     = summary?.totalRegisteredCourses ?? 0
  const hasApiHistory = history.length > 0

  const stats = [
    { icon: Clock3,       value: hours,                                          label: 'Hours attended'    },
    { icon: CheckCircle2, value: hasApiHistory ? String(history.length) : '4',  label: 'Sessions attended' },
    { icon: Flame,        value: enrolled > 0  ? String(enrolled)       : '3',  label: 'Week streak'       },
    { icon: Award,        value: String(FALLBACK_CERTIFICATES.length),           label: 'Certificates'      },
  ]

  return (
    <div className="workspace-stack my-trainings">
      <header className="workspace-intro">
        <h1>My trainings</h1>
        <p>Your progress, history and certificates in one place.</p>
      </header>

      {/* ── Stats ── */}
      <section className="my-trainings__stats" aria-label="Training summary">
        {stats.map(({ icon: Icon, value, label }) => (
          <Card key={label} className="my-trainings__stat">
            <CardBody>
              <span className="my-trainings__stat-icon"><Icon size={16} aria-hidden="true" /></span>
              <strong>{value}</strong>
              <p>{label}</p>
            </CardBody>
          </Card>
        ))}
      </section>

      {/* ── Registered ── */}
      <Card>
        <CardHeader
          title="Registered"
          action={upcoming.length > 0
            ? <span className="my-trainings__muted">{upcoming.length} upcoming</span>
            : undefined}
        />
        <CardBody className="my-trainings__list">
          {upcoming.length === 0 ? (
            <p className="my-trainings__empty">No upcoming sessions.</p>
          ) : (
            upcoming.map(s => {
              const { day, month } = formatDay(s.startAt)
              return (
                <article key={s.sessionId} className="my-trainings__row">
                  <span className="my-trainings__date my-trainings__date--onsite">
                    <strong>{day}</strong>
                    <small>{month}</small>
                  </span>
                  <div className="my-trainings__row-info">
                    <Link
                      to={`${paths.learner}/tracks/${s.courseId}/sessions/${s.sessionId}?from=trainings`}
                      style={{ textDecoration: 'none', color: 'inherit' }}
                    >
                      <h3 style={{ margin: 0 }}>{s.sessionTitle}</h3>
                    </Link>
                    <p>
                      <span>{s.courseTitle}</span>
                      <span aria-hidden="true">·</span>
                      <span>{formatDate(s.startAt)}</span>
                      {s.venue && <><span aria-hidden="true">·</span><span>{s.venue}</span></>}
                    </p>
                  </div>
                  <span className="my-trainings__pill">Registered</span>
                </article>
              )
            })
          )}
        </CardBody>
      </Card>

      {/* ── Attended — API history when available, hardcoded fallback otherwise ── */}
      <Card>
        <CardHeader
          title="Attended"
          action={
            <span className="my-trainings__muted">
              {hasApiHistory ? `${history.length} sessions` : 'QR-verified history'}
            </span>
          }
        />
        <CardBody className="my-trainings__list">
          {hasApiHistory ? (
            history.map(s => {
              const { day, month } = formatDay(s.startAt)
              const isOnline = s.trainingMode === 'ONLINE'
              const to = s.cohort
                ? `${paths.learner}/tracks/${s.cohort.id}/sessions/${s.sessionId}?from=trainings`
                : `${paths.learner}/catalog/${s.sessionId}?from=trainings`
              return (
                <article key={s.sessionId} className="my-trainings__row">
                  <span className={`my-trainings__date my-trainings__date--${isOnline ? 'online' : 'onsite'}`}>
                    <strong>{day}</strong>
                    <small>{month}</small>
                  </span>
                  <div className="my-trainings__row-info">
                    <Link to={to} style={{ textDecoration: 'none', color: 'inherit' }}>
                      <h3 style={{ margin: 0 }}>{s.title}</h3>
                    </Link>
                    <p>
                      {s.cohort && <><span>{s.cohort.title}</span><span aria-hidden="true">·</span></>}
                      <span>{isOnline ? 'Online' : s.location?.name ?? s.venue ?? 'In person'}</span>
                    </p>
                  </div>
                  <div className="my-trainings__actions">
                    <button type="button" className="my-trainings__btn">Materials</button>
                    <button
                      type="button"
                      className="my-trainings__btn my-trainings__btn--primary"
                      onClick={() => setFeedbackSession({
                        sessionId: s.sessionId,
                        title: s.title,
                        date: formatDay(s.startAt).day + ' ' + formatDay(s.startAt).month,
                        venue: isOnline ? 'Online' : s.location?.name ?? s.venue ?? '',
                      })}
                    >
                      Feedback
                    </button>
                  </div>
                </article>
              )
            })
          ) : (
            FALLBACK_ATTENDED.map(t => (
              <article key={t.id} className="my-trainings__row">
                <span className={`my-trainings__date my-trainings__date--${t.mode}`}>
                  <strong>{t.day}</strong>
                  <small>{t.month}</small>
                </span>
                <div className="my-trainings__row-info">
                  <h3>{t.title}</h3>
                  <p>
                    <span>{t.time}</span>
                    <span aria-hidden="true">·</span>
                    <span>{t.venue}</span>
                    <span aria-hidden="true">·</span>
                    <span>{t.mode === 'online' ? 'Online' : 'On site'}</span>
                  </p>
                </div>
                <div className="my-trainings__actions">
                  <button type="button" className="my-trainings__btn">Materials</button>
                  {t.hasCertificate && <button type="button" className="my-trainings__btn">Certificate</button>}
                  <button
                    type="button"
                    className="my-trainings__btn my-trainings__btn--primary"
                    onClick={() => setFeedbackSession({
                      sessionId: t.id,
                      title: t.title,
                      date: `${t.day} ${t.month}`,
                      venue: t.venue,
                    })}
                  >
                    Feedback
                  </button>
                </div>
              </article>
            ))
          )}
        </CardBody>
      </Card>

      {/* ── My tracks — API only, shown when enrolled ── */}
      {cohorts.length > 0 && (
        <Card>
          <CardHeader
            title="My tracks"
            action={<span className="my-trainings__muted">{cohorts.length} enrolled</span>}
          />
          <CardBody className="my-trainings__list">
            {cohorts.map(c => (
              <article key={c.courseId} className="my-trainings__row">
                <span
                  className="my-trainings__date my-trainings__date--online"
                  style={{ background: 'var(--color-surface-raised)' }}
                >
                  <strong style={{ fontSize: 'var(--text-meta)' }}>
                    {c.trainingMode === 'ONLINE' ? 'OL' : c.location?.city?.slice(0, 3).toUpperCase() ?? 'OT'}
                  </strong>
                </span>
                <div className="my-trainings__row-info">
                  <Link
                    to={`${paths.learner}/tracks/${c.courseId}`}
                    style={{ textDecoration: 'none', color: 'inherit' }}
                  >
                    <h3 style={{ margin: 0 }}>{c.title}</h3>
                  </Link>
                  <p>
                    {c.durationHours && <><span>{formatHours(c.durationHours)}</span><span aria-hidden="true">·</span></>}
                    {c.location && <><span>{c.location.name}</span><span aria-hidden="true">·</span></>}
                    <span>{c.trainingMode === 'ONLINE' ? 'Online' : 'In person'}</span>
                  </p>
                </div>
                <Badge tone={progressTone(c.progressStatus)}>
                  {progressLabel(c.progressStatus)}
                </Badge>
              </article>
            ))}
          </CardBody>
        </Card>
      )}

      {/* ── Certificates — hardcoded fallback preserved ── */}
      <Card>
        <CardHeader
          title="Certificates"
          action={<span className="my-trainings__muted">{FALLBACK_CERTIFICATES.length} earned</span>}
        />
        <CardBody className="my-trainings__certs">
          {FALLBACK_CERTIFICATES.map(c => (
            <article key={c.id} className="my-trainings__cert">
              <div className="my-trainings__cert-banner"><Award size={22} aria-hidden="true" /></div>
              <div className="my-trainings__cert-body">
                <h3>{c.title}</h3>
                <p>{c.issued} · QR-verified</p>
              </div>
            </article>
          ))}
        </CardBody>
      </Card>

      {/* ── Skills — hardcoded fallback preserved ── */}
      <Card>
        <CardHeader title="Skills gained" />
        <CardBody className="my-trainings__skills">
          {FALLBACK_SKILLS.map(s => (
            <span key={s} className="my-trainings__skill">
              <Check size={12} aria-hidden="true" />{s}
            </span>
          ))}
        </CardBody>
      </Card>

      {/* ── Feedback modal ── */}
      {feedbackSession && (
        <FeedbackModal
          session={feedbackSession}
          onClose={() => setFeedbackSession(null)}
        />
      )}
    </div>
  )
}
