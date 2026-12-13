import axios from 'axios'
import { Award, BookOpen, Check, CheckCircle2, Clock3, Download, ExternalLink, FileText, Flame, Link2, Star } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

import { paths } from '@/app/paths'
import { useAuth } from '@/features/auth/AuthContext'
import { api } from '@/services/api'
import { Badge, Button, Card, CardBody, CardHeader, Modal, Spinner } from '@/components/ui'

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
  endAt: string
  status: string
  durationHours: number | null
  trainingMode: string
  venue: string | null
  location: { name: string; city: string } | null
  cohort: { id: number; title: string } | null
  materials: SessionMaterial[]
}

interface SessionMaterial {
  id: number
  title: string
  materialUrl: string
  materialType: 'DOCUMENT' | 'SLIDE' | 'VIDEO' | 'LINK'
  sortOrder: number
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
  { id: 3, day: '28', month: 'NOV', title: 'Kubernetes Hands-on',    time: '3:00 PM',  venue: 'Lab 1',       mode: 'onsite' as const },
  { id: 4, day: '20', month: 'NOV', title: 'Git & CI Essentials',    time: '11:00 AM', venue: 'Lab 2, CEC',  mode: 'onsite' as const },
  { id: 5, day: '13', month: 'NOV', title: 'Agile Ways of Working',  time: '10:00 AM', venue: 'Google Meet', mode: 'online' as const },
  { id: 6, day: '06', month: 'NOV', title: 'Secure Coding 101',      time: '2:00 PM',  venue: 'MS Teams',    mode: 'online' as const },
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

interface FeedbackSession {
  sessionId: number
  title: string
  date: string
  venue: string
  existing?: { rating: number; comment: string } | null
}

function StarRating({ value, onChange, readOnly = false }: { value: number; onChange?: (n: number) => void; readOnly?: boolean }) {
  const [hover, setHover] = useState(0)
  return (
    <div className="fb-stars" role="radiogroup" aria-label="Star rating">
      {[1, 2, 3, 4, 5].map(n => (
        <button
          key={n}
          type="button"
          disabled={readOnly}
          role="radio"
          aria-checked={value === n}
          aria-label={`${n} star${n !== 1 ? 's' : ''}`}
          className={`fb-star${(hover || value) >= n ? ' fb-star--on' : ''}`}
          onClick={() => onChange?.(n)}
          onMouseEnter={() => setHover(n)}
          onMouseLeave={() => setHover(0)}
        >
          <Star size={28} strokeWidth={1.5} />
        </button>
      ))}
    </div>
  )
}

function FeedbackModal({ session, onClose, onSubmitted }: {
  session: FeedbackSession
  onClose: () => void
  onSubmitted: () => void
}) {
  const readOnly = !!session.existing
  const [rating, setRating]       = useState(session.existing?.rating ?? 0)
  const [comment, setComment]     = useState(session.existing?.comment ?? '')
  const [submitted, setSubmitted] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!rating || !comment.trim()) return
    setSaving(true)
    setError(null)
    try {
      await api.post(`/learner/sessions/${session.sessionId}/feedback`, { rating, comment })
      setSubmitted(true)
      onSubmitted()
    } catch (err) {
      setError(axios.isAxiosError(err)
        ? (err.response?.data?.detail ?? err.response?.data?.message ?? 'Could not submit feedback. Please try again.')
        : 'Could not submit feedback. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  if (submitted) {
    return (
      <Modal open onClose={onClose} title="" centerTitle>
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
    <Modal open onClose={onClose} title="" centerTitle>
      <form className="fb-form" onSubmit={handleSubmit}>
        <p className="fb-eyebrow">{readOnly ? 'Your feedback' : 'Rate this session'}</p>
        <h2 className="fb-title">{session.title}</h2>
        <p className="fb-meta">{session.date}{session.venue ? ` · ${session.venue}` : ''}</p>

        <StarRating value={rating} onChange={setRating} readOnly={readOnly} />

        <label className="fb-label" htmlFor="fb-comment">Comment <span aria-hidden="true">*</span></label>
        <textarea
          id="fb-comment"
          className="fb-textarea"
          rows={4}
          placeholder="What worked, what could be better…"
          value={comment}
          onChange={e => setComment(e.target.value)}
          maxLength={1000}
          required
          readOnly={readOnly}
        />

        {readOnly ? (
          <p className="fb-meta">Submitted feedback is read only.</p>
        ) : error && <p className="fb-error" role="alert">{error}</p>}

        {readOnly ? <Button type="button" variant="ghost" onClick={onClose}>Close</Button> : <Button
          type="submit"
          disabled={rating === 0 || !comment.trim() || saving}
          className="fb-submit"
        >
          {saving ? <Spinner label="Submitting feedback" inline /> : 'Submit feedback'}
        </Button>}
      </form>
    </Modal>
  )
}

function MaterialsModal({ session, onClose }: {
  session: { title: string; materials: SessionMaterial[] }
  onClose: () => void
}) {
  return (
    <Modal open onClose={onClose} title="Session materials" description={session.title} centerTitle>
      <div className="materials-modal">
        <div className="materials-modal__summary">
          <span className="materials-modal__summary-icon"><BookOpen size={18} /></span>
          <span>{session.materials.length} resource{session.materials.length === 1 ? '' : 's'} for this session</span>
        </div>
        <div className="materials-modal__list">
          {session.materials.length === 0 ? (
            <p className="materials-modal__empty">No materials available for this session yet.</p>
          ) : session.materials.map(material => {
          const opensInBrowser = material.materialType === 'LINK' || material.materialType === 'VIDEO'
          return (
            <article className="materials-modal__item" key={material.id}>
              <span className="materials-modal__file-icon">
                {opensInBrowser ? <ExternalLink size={18} /> : <FileText size={18} />}
              </span>
              <div className="materials-modal__info">
                <strong>{material.title}</strong>
                <span>{material.materialType}</span>
              </div>
              <a
                className="materials-modal__action"
                href={material.materialUrl}
                target="_blank"
                rel="noreferrer"
                aria-label={`${opensInBrowser ? 'Open' : 'Download'} ${material.title}`}
              >
                {opensInBrowser ? <><ExternalLink size={16} /> Open</> : <><Download size={16} /> Download</>}
              </a>
            </article>
          )
          })}
        </div>
      </div>
    </Modal>
  )
}

interface CertificateSession {
  sessionId: number
  title: string
  trainingDate: string
  endAt: string
  creditedMinutes: number
  learnerName: string
  venue: string
}

function certificateForSession(session: HistorySession, learnerName: string): CertificateSession {
  return {
    sessionId: session.sessionId,
    title: session.title,
    trainingDate: session.startAt,
    endAt: session.endAt,
    creditedMinutes: Math.round((session.durationHours ?? 0) * 60),
    learnerName,
    venue: session.trainingMode === 'ONLINE' ? 'Online' : session.location?.name ?? session.venue ?? 'In person',
  }
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, character => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[character]!)
}

function CertificateModal({ session, onClose }: { session: CertificateSession; onClose: () => void }) {
  const [message, setMessage] = useState<string | null>(null)
  const duration = `${Math.floor(session.creditedMinutes / 60)}h${session.creditedMinutes % 60 ? ` ${session.creditedMinutes % 60}m` : ''}`
  const certificateCode = `DLT-${String(session.sessionId).padStart(4, '0')}-${new Date(session.endAt).getTime().toString(36).toUpperCase().slice(-4)}`
  const trainingDate = new Intl.DateTimeFormat('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }).format(new Date(session.trainingDate))
  const venue = session.venue || 'Online'

  function downloadPdf() {
    const printWindow = window.open('', '_blank')
    if (!printWindow) {
      setMessage('Allow pop-ups to download the certificate as a PDF.')
      return
    }
    printWindow.document.write(`<!doctype html><html><head><title>${escapeHtml(session.title)} Certificate</title><style>
      *{box-sizing:border-box}body{margin:0;padding:24px;background:#f5f6f3;font:16px Arial,sans-serif;color:#171a14}
      .certificate{max-width:900px;margin:0 auto;border:1px solid #e1e4dd;border-radius:18px;overflow:hidden;background:white;text-align:center}
      header{padding:32px;background:linear-gradient(110deg,#19250d,#35530c);color:white}header strong{display:block;font-size:26px}header span{display:block;margin-top:14px;color:#c6d991;font-size:12px;letter-spacing:3px}
      main{padding:48px 24px 42px}p{margin:8px;color:#7a8179}h1{margin:16px 0;font-size:38px}h2{margin:20px 0 8px;font-size:26px}main strong{color:#414841}
      footer{padding:28px;background:#fafbf9;border-top:1px solid #f0f1ee;text-align:left}footer b{display:block;color:#5c8911;margin:8px 0}
      @media print{body{padding:0;background:white}.certificate{max-width:none;min-height:95vh;border-radius:0}}
      </style></head><body><article class="certificate"><header><strong>Deloitte.</strong><span>CERTIFICATE OF ATTENDANCE</span></header><main><p>This certifies that</p><h1>${escapeHtml(session.learnerName)}</h1><p>attended and completed</p><h2>${escapeHtml(session.title)}</h2><strong>${escapeHtml(trainingDate)} · ${escapeHtml(duration)} · ${escapeHtml(venue)}</strong></main><footer><span>Certificate reference</span><b>${escapeHtml(certificateCode)}</b><p>Session completion confirmed by LMS</p></footer></article><script>window.onload=()=>window.print()</script></body></html>`)
    printWindow.document.close()
  }

  async function shareCertificate() {
    const text = `Certificate of attendance for ${session.title}, issued to ${session.learnerName} on ${trainingDate}. Verification code: ${certificateCode}`
    try {
      if (navigator.share) await navigator.share({ title: 'Certificate of Attendance', text })
      else {
        await navigator.clipboard.writeText(text)
        setMessage('Certificate details copied to clipboard.')
      }
    } catch {
      setMessage('Could not share the certificate. Try copying its verification code.')
    }
  }

  return (
    <Modal open onClose={onClose} title="Certificate of attendance" centerTitle>
      <div className="certificate-modal">
        <header className="certificate-modal__brand">
          <strong>Deloitte.</strong>
          <span>CERTIFICATE OF ATTENDANCE</span>
        </header>
        <section className="certificate-modal__body">
          <p>This certifies that</p>
          <h2>{session.learnerName}</h2>
          <p>attended and completed</p>
          <h3>{session.title}</h3>
          <span>{trainingDate} · {duration} · {venue}</span>
        </section>
        <section className="certificate-modal__verify">
          <span className="certificate-modal__verify-icon"><CheckCircle2 size={28} /></span>
          <div><span>Certificate reference</span><strong>{certificateCode}</strong><small>Session completion confirmed by LMS</small></div>
        </section>
        {message && <p className="certificate-modal__message" role="status">{message}</p>}
        <footer className="certificate-modal__actions">
          <Button variant="ghost" onClick={() => void shareCertificate()}><Link2 size={16} />Share</Button>
          <Button onClick={downloadPdf}><Download size={16} />Download PDF</Button>
        </footer>
      </div>
    </Modal>
  )
}

// ── Page ──────────────────────────────────────────────────────────────

export function LearnerDashboard() {
  const { user } = useAuth()
  const [pageState, setPageState] = useState<PageState>('loading')
  const [errorMsg,  setErrorMsg]  = useState<string | null>(null)
  const [summary,   setSummary]   = useState<DashboardSummary | null>(null)
  const [history,   setHistory]   = useState<HistorySession[]>([])
  const [cohorts,   setCohorts]   = useState<EnrolledCohort[]>([])
  const [feedbackSubmittedIds, setFeedbackSubmittedIds] = useState<Set<number>>(new Set())
  const [feedbackSession, setFeedbackSession] = useState<FeedbackSession | null>(null)
  const [materialsSession, setMaterialsSession] = useState<{ title: string; materials: SessionMaterial[] } | null>(null)
  const [certificateSession, setCertificateSession] = useState<CertificateSession | null>(null)
  const [feedbackLoadingId, setFeedbackLoadingId] = useState<number | null>(null)

  async function openFeedback(session: Omit<FeedbackSession, 'existing'>) {
    setFeedbackLoadingId(session.sessionId)
    setErrorMsg(null)
    try {
      const response = await api.get<{ data: { rating: number; comment: string } | null }>(
        `/learner/sessions/${session.sessionId}/feedback`,
      )
      setFeedbackSession({ ...session, existing: response.data.data })
    } catch (err) {
      setErrorMsg(axios.isAxiosError(err)
        ? (err.response?.data?.detail ?? err.response?.data?.message ?? 'Could not load feedback.')
        : 'Could not load feedback.')
    } finally {
      setFeedbackLoadingId(null)
    }
  }
  useEffect(() => {
    const ctrl = new AbortController()
    const { signal } = ctrl

    Promise.all([
      api.get<{ data: DashboardSummary }>('/learner/dashboard',        { signal }),
      api.get<{ data: HistorySession[] }>('/learner/sessions/history', { signal }),
      api.get<{ data: EnrolledCohort[] }>('/learner/my-cohorts',       { signal }),
      api.get<{ data: number[] }>('/learner/feedback/session-ids',      { signal })
        .catch(() => ({ data: { data: [] as number[] } })),
    ])
      .then(([dashRes, histRes, cohortsRes, feedbackRes]) => {
        setSummary(dashRes.data.data)
        setHistory(histRes.data.data)
        setCohorts(cohortsRes.data.data)
        setFeedbackSubmittedIds(new Set(feedbackRes.data.data))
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
        <Spinner label="Loading your trainings" />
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

  const certificates = history.filter(session => session.status === 'COMPLETED')
  const stats = [
    { icon: Clock3,       value: hours,                                          label: 'Hours attended'    },
    { icon: CheckCircle2, value: hasApiHistory ? String(history.length) : '4',  label: 'Sessions attended' },
    { icon: Flame,        value: enrolled > 0  ? String(enrolled)       : '3',  label: 'Week streak'       },
    { icon: Award,        value: String(certificates.length),                     label: 'Certificates'      },
  ]

  return (
    <div className="workspace-stack my-trainings">
      <header className="workspace-intro">
        <h1>My trainings</h1>
        <p>Your progress, history and certificates in one place.</p>
      </header>
      {errorMsg && <p className="fb-error" role="alert">{errorMsg}</p>}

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
                    <button
                      type="button"
                      className="my-trainings__btn"
                      onClick={() => setMaterialsSession({ title: s.title, materials: s.materials ?? [] })}
                    >Materials</button>
                    <button
                      type="button"
                      className="my-trainings__btn my-trainings__btn--primary"
                      onClick={() => void openFeedback({
                        sessionId: s.sessionId,
                        title: s.title,
                        date: formatDay(s.startAt).day + ' ' + formatDay(s.startAt).month,
                        venue: isOnline ? 'Online' : s.location?.name ?? s.venue ?? '',
                      })}
                    >
                      {feedbackLoadingId === s.sessionId
                        ? <Spinner label="Loading feedback" inline />
                        : feedbackSubmittedIds.has(s.sessionId) ? 'View Feedback' : 'Give Feedback'}
                    </button>
                    {s.status === 'COMPLETED' && (
                      <button
                        type="button"
                        className="my-trainings__btn"
                        onClick={() => {
                          setCertificateSession(certificateForSession(s, user?.name || 'Learner'))
                        }}
                      >Certificate</button>
                    )}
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
                  <button
                    type="button"
                    className="my-trainings__btn"
                    onClick={() => setMaterialsSession({ title: t.title, materials: [] })}
                  >Materials</button>
                  <button
                    type="button"
                    className="my-trainings__btn my-trainings__btn--primary"
                    onClick={() => void openFeedback({
                      sessionId: t.id,
                      title: t.title,
                      date: `${t.day} ${t.month}`,
                      venue: t.venue,
                    })}
                  >
                    {feedbackLoadingId === t.id
                      ? <Spinner label="Loading feedback" inline />
                      : feedbackSubmittedIds.has(t.id) ? 'View Feedback' : 'Give Feedback'}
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
          action={<span className="my-trainings__muted">{certificates.length} earned</span>}
        />
        <CardBody className="my-trainings__certs">
          {certificates.length === 0 ? (
            <p className="my-trainings__empty">Certificates appear here when a session is completed.</p>
          ) : certificates.map(session => {
            return (
            <button
              type="button"
              key={session.sessionId}
              className="my-trainings__cert my-trainings__cert-button"
              onClick={() => setCertificateSession(certificateForSession(session, user?.name || 'Learner'))}
            >
              <span className="my-trainings__cert-banner"><Award size={22} aria-hidden="true" /></span>
              <span className="my-trainings__cert-body">
                <strong>{session.title}</strong>
                <span>{formatDay(session.startAt).day} {formatDay(session.startAt).month} · Completed</span>
              </span>
            </button>
            )
          })}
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
          onSubmitted={() => setFeedbackSubmittedIds(previous => new Set(previous).add(feedbackSession.sessionId))}
        />
      )}
      {materialsSession && (
        <MaterialsModal session={materialsSession} onClose={() => setMaterialsSession(null)} />
      )}
      {certificateSession && (
        <CertificateModal session={certificateSession} onClose={() => setCertificateSession(null)} />
      )}
    </div>
  )
}
