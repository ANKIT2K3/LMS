import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, Check, PlayCircle } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import axios from 'axios'

import { api } from '@/services/api'
import { paths } from '@/app/paths'
import { Spinner } from '@/components/ui'
import './learningtracks.css'
import './course-detail.css'

// ── Types ─────────────────────────────────────────────────────────────────────

interface TrainerInfo  { id: number; name: string; email: string }
interface LocationInfo { id: number; name: string; city: string }

interface Cohort {
  id: number
  title: string
  description: string
  trainingMode: string
  startDate: string | null
  endDate:   string | null
  durationHours: number
  confirmedRegistrations: number
  remainingSeats: number | null
  status: string
  progressStatus: string
  trainer:  TrainerInfo
  location: LocationInfo | null
}

interface SessionDetail {
  sessionId: number
  title: string
  description: string
  venue: string | null
  meetingUrl: string | null
  startAt: string
  endAt: string
  durationHours: number
  status: string        // SCHEDULED | ONGOING | COMPLETED | CANCELLED
  progressStatus: string
  trainingMode: string
  trainer: TrainerInfo
  location: LocationInfo | null
}

// Map backend session status → the same 4 UI statuses the original design used
type SessionUIStatus = 'completed' | 'registered' | 'available' | 'scheduled'

function toUIStatus(session: SessionDetail, enrolled: boolean): SessionUIStatus {
  if (session.status === 'COMPLETED')              return 'completed'
  if (session.status === 'ONGOING')                return 'registered'
  if (enrolled && session.status === 'SCHEDULED')  return 'registered'
  if (session.status === 'SCHEDULED')              return 'available'
  return 'scheduled'
}

const sessionStatusLabel: Record<SessionUIStatus, string> = {
  completed:  'Completed',
  registered: 'You are registered',
  available:  'Included in this track',
  scheduled:  'Scheduled soon',
}

// ── Page ──────────────────────────────────────────────────────────────────────

type PageState =
  | { kind: 'loading' }
  | { kind: 'error'; message: string }
  | { kind: 'ok'; cohort: Cohort; sessions: SessionDetail[]; enrolled: boolean }

export function LearningTrackDetailPage() {
  const { trackId } = useParams<{ trackId: string }>()
  const [state, setState]       = useState<PageState>({ kind: 'loading' })
  const [enrolling, setEnrolling] = useState(false)
  const [enrollMsg, setEnrollMsg] = useState<string | null>(null)
  const request = useRef<AbortController | null>(null)

  useEffect(() => {
    if (!trackId) return
    setState({ kind: 'loading' })
    setEnrolling(false)
    setEnrollMsg(null)
    const ctrl = new AbortController()
    request.current = ctrl

    Promise.all([
      api.get<{ data: Cohort }>(`/cohorts/${trackId}`, { signal: ctrl.signal }),
      api.get<{ data: SessionDetail[] }>(`/cohorts/${trackId}/sessions`, { signal: ctrl.signal }),
      api.get<{ data: { courseId: number }[] }>('/learner/my-cohorts', { signal: ctrl.signal })
        .catch(() => ({ data: { data: [] as { courseId: number }[] } })),
    ])
      .then(([cohortRes, sessionsRes, enrolledRes]) => {
        const enrolled = enrolledRes.data.data.some(e => String(e.courseId) === trackId)
        setState({
          kind: 'ok',
          cohort:   cohortRes.data.data,
          sessions: sessionsRes.data.data,
          enrolled,
        })
      })
      .catch((e: unknown) => {
        if (axios.isCancel(e)) return
        setState({ kind: 'error', message: 'Learning track not found.' })
      })

    const refresh = () => {
      void api.get<{ data: Cohort }>(`/cohorts/${trackId}`, { signal: ctrl.signal }).then(({ data }) => {
        if (!ctrl.signal.aborted) setState(prev => prev.kind === 'ok' ? { ...prev, cohort: data.data } : prev)
      }).catch(() => { /* Keep the last known availability while offline. */ })
    }
    window.addEventListener('focus', refresh)
    return () => {
      window.removeEventListener('focus', refresh)
      ctrl.abort()
    }
  }, [trackId])

  async function handleEnroll() {
    const signal = request.current?.signal
    if (!signal || signal.aborted || state.kind !== 'ok' || state.enrolled || enrolling
        || state.cohort.status !== 'PUBLISHED' || state.cohort.remainingSeats === 0) return
    setEnrolling(true)
    setEnrollMsg(null)
    try {
      await api.post(`/learner/cohorts/${trackId}/enroll`, undefined, { signal })
      if (!signal.aborted) {
        setState(prev => prev.kind === 'ok' ? { ...prev, enrolled: true } : prev)
      }
    } catch (err: unknown) {
      if (!signal.aborted) {
        const data = axios.isAxiosError(err) ? err.response?.data : null
        setEnrollMsg(data?.message ?? data?.error ?? 'Enrollment failed. Please try again.')
      }
    }
    if (signal.aborted) return
    try {
      const { data } = await api.get<{ data: Cohort }>(`/cohorts/${trackId}`, { signal })
      if (!signal.aborted) setState(prev => prev.kind === 'ok' ? { ...prev, cohort: data.data } : prev)
    } catch { /* Preserve the enrollment result if availability cannot refresh. */ }
    if (!signal.aborted) setEnrolling(false)
  }

  // ── Loading ───────────────────────────────────────────────────────────────

  if (state.kind === 'loading') {
    return (
      <div className="learning-track-detail">
        <Link className="course-back" to={`${paths.learner}/tracks`}>
          <ArrowLeft size={17} aria-hidden="true" />
          Back to tracks
        </Link>
        <Spinner label="Loading track" />
      </div>
    )
  }

  if (state.kind === 'error') {
    return (
      <div className="learning-track-detail">
        <Link className="course-back" to={`${paths.learner}/tracks`}>
          <ArrowLeft size={17} aria-hidden="true" />
          Back to tracks
        </Link>
        <p className="learning-track-detail__not-found">{state.message}</p>
      </div>
    )
  }

  // ── Render ────────────────────────────────────────────────────────────────

  const { cohort, sessions, enrolled } = state
  const { remainingSeats } = cohort
  const full = remainingSeats === 0
  const registrationOpen = cohort.status === 'PUBLISHED'

  const completedSessions = sessions.filter(s => s.status === 'COMPLETED').length
  const progress = sessions.length > 0
    ? Math.round((completedSessions / sessions.length) * 100)
    : 0

  return (
    <div className="learning-track-detail">
      <Link className="course-back" to={`${paths.learner}/tracks`}>
        <ArrowLeft size={17} aria-hidden="true" />
        Back to tracks
      </Link>

      {/* ── Hero — identical structure to original ── */}
      <section className="learning-track-detail__hero" data-color="green">
        <span className="learning-track-detail__eyebrow">
          Learning track · {completedSessions} of {sessions.length} complete
        </span>
        <h1>{cohort.title}</h1>
        <p>{cohort.description}</p>
        <p aria-live="polite">
          {cohort.confirmedRegistrations} enrolled · {full ? 'Track full' : remainingSeats == null ? 'Unlimited seats' : `${remainingSeats} seats remaining`}
        </p>
        <div className="learning-track-detail__progress-row">
          <div
            className="learning-track-detail__progress"
            role="progressbar"
            aria-label={`${cohort.title}: ${completedSessions} of ${sessions.length} sessions completed`}
            aria-valuemin={0}
            aria-valuemax={sessions.length}
            aria-valuenow={completedSessions}
          >
            <span style={{ width: `${progress}%` }} />
          </div>
          <strong>{progress}%</strong>
        </div>

        {/* Single enroll CTA — only new addition to the hero */}
        <div style={{ marginTop: 'var(--space-2)' }}>
          {enrolled ? (
            <button
              className="learning-track-detail__action"
              type="button"
              disabled
              style={{ opacity: 0.9 }}
            >
              <Check size={12} aria-hidden="true" />
              Enrolled in this track
            </button>
          ) : (
            <button
              className="learning-track-detail__action"
              type="button"
              onClick={handleEnroll}
              disabled={enrolling || full || !registrationOpen}
              style={{ borderColor: 'rgba(255,255,255,0.5)', background: 'rgba(255,255,255,0.12)', color: '#fff' }}
            >
              <PlayCircle size={12} aria-hidden="true" />
              {enrolling ? <Spinner label="Enrolling" inline /> : !registrationOpen ? 'Enrollment closed' : full ? 'Track is full' : 'Enroll in track'}
            </button>
          )}
          {enrollMsg && (
            <p style={{ marginTop: 'var(--space-2)', fontSize: 'var(--text-meta)', color: 'rgba(255,255,255,0.8)' }}>
              {enrollMsg}
            </p>
          )}
        </div>
      </section>

      {/* ── Sessions path — identical structure to original ── */}
      <section className="learning-track-detail__path" aria-label={`${cohort.title} path`}>
        <header className="learning-track-detail__path-header">
          <h2>Path</h2>
          <span>{sessions.length} sessions</span>
        </header>
        <ol className="learning-track-detail__sessions">
          {sessions.map((session, index) => {
            const uiStatus = toUIStatus(session, enrolled)
            return (
              <li
                className="learning-track-detail__session"
                data-status={uiStatus}
                key={session.sessionId}
              >
                <span className="learning-track-detail__step" aria-hidden="true">
                  {uiStatus === 'completed' ? <Check size={14} /> : index + 1}
                </span>
                <div className="learning-track-detail__session-copy">
                  <Link
                    to={`${paths.learner}/tracks/${trackId}/sessions/${session.sessionId}`}
                    className="learning-track-detail__session-link"
                  >
                    <h3>{session.title}</h3>
                  </Link>
                  <p>{sessionStatusLabel[uiStatus]}</p>
                </div>
                <Link
                  to={`${paths.learner}/tracks/${trackId}/sessions/${session.sessionId}`}
                  className="learning-track-detail__action"
                  aria-label={`View details: ${session.title}`}
                >
                  View
                </Link>
              </li>
            )
          })}
        </ol>
      </section>

      <p className="learning-track-detail__certificate">
        Finish all {sessions.length} sessions to earn the track certificate.
      </p>
    </div>
  )
}
