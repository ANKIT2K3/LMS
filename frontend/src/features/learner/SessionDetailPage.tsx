import { useEffect, useState } from 'react'
import { useParams, useSearchParams, Link } from 'react-router-dom'
import {
  ArrowLeft,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  Download,
  ExternalLink,
  Link2,
  MapPin,
  Users,
  Video,
} from 'lucide-react'
import { api } from '@/services/api'
import { Spinner } from '@/components/ui'
import { paths } from '@/app/paths'
import './event-detail.css'

// ── Types ─────────────────────────────────────────────────────────────────────

interface TrainerInfo  { id: number; name: string; email: string }
interface LocationInfo { id: number; name: string; city: string }
interface MaterialInfo {
  id: number
  title: string
  materialUrl: string
  materialType: 'DOCUMENT' | 'SLIDE' | 'VIDEO' | 'LINK'
  sortOrder: number
}
interface CohortInfo {
  id: number
  title: string
  description: string
  startDate: string | null
  endDate: string | null
  durationHours: number
  status: string
  progressStatus: string
}

interface SessionDetail {
  sessionId: number
  title: string
  description: string
  trainingMode: 'ONLINE' | 'OFFLINE'
  startAt: string
  endAt: string
  durationHours: number
  capacity: number | null
  status: string
  progressStatus: string
  venue: string | null
  meetingUrl: string | null
  trainer: TrainerInfo
  location: LocationInfo | null
  cohort: CohortInfo | null
  materials: MaterialInfo[]
}

type PageState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ok'; session: SessionDetail }

// ── Helpers ───────────────────────────────────────────────────────────────────

const MATERIAL_ICON = {
  DOCUMENT: <Download size={15} />,
  SLIDE:    <Download size={15} />,
  VIDEO:    <Video size={15} />,
  LINK:     <Link2 size={15} />,
} as const

function decorationLabel(title: string): string {
  const stopWords = new Set(['and', 'the', 'for', 'with', '&', 'to', 'of', 'in', 'a', 'an'])
  const word = title
    .split(/[\s&]+/)
    .find(part => part.length > 2 && !stopWords.has(part.toLowerCase()))
  return (word ?? title.split(' ')[0] ?? 'SESSION').toUpperCase()
}

function formatDate(dateStr: string): string {
  const date = new Date(dateStr)
  if (Number.isNaN(date.getTime())) return dateStr
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit', month: 'short', hour: 'numeric', minute: '2-digit',
  }).format(date)
}

function formatCalendarDate(dateStr: string): string {
  return new Date(dateStr).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')
}

function escapeIcal(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;')
}

function sessionSlug(title: string): string {
  return title.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'session'
}

function locationLabel(session: SessionDetail): string {
  if (session.venue) return session.venue
  if (session.location) return `${session.location.name}, ${session.location.city}`
  return session.trainingMode === 'ONLINE' ? 'Online' : 'Venue details to be confirmed'
}

// ── Page ──────────────────────────────────────────────────────────────────────

export function SessionDetailPage() {
  const { sessionId, trackId } = useParams<{ sessionId: string; trackId: string }>()
  const [searchParams] = useSearchParams()
  const fromTrainings = searchParams.get('from') === 'trainings'

  const [state, setState] = useState<PageState>({ status: 'loading' })
  const [actionMessage, setActionMessage] = useState<string | null>(null)

  useEffect(() => {
    if (!sessionId) {
      setState({ status: 'error', message: 'Session not found.' })
      return
    }
    const controller = new AbortController()
    setState({ status: 'loading' })
    setActionMessage(null)

    api.get<{ message: string; data: SessionDetail }>(`/sessions/${sessionId}`, {
      signal: controller.signal,
    })
      .then(res => {
        if (!controller.signal.aborted) setState({ status: 'ok', session: res.data.data })
      })
      .catch(() => {
        if (!controller.signal.aborted) setState({ status: 'error', message: 'Session not found.' })
      })

    return () => controller.abort()
  }, [sessionId])

  function addToCalendar(session: SessionDetail) {
    const calContent = [
      'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Deloitte//LMS//EN',
      'BEGIN:VEVENT',
      `UID:session-${session.sessionId}@lms`,
      `DTSTAMP:${formatCalendarDate(new Date().toISOString())}`,
      `DTSTART:${formatCalendarDate(session.startAt)}`,
      `DTEND:${formatCalendarDate(session.endAt)}`,
      `SUMMARY:${escapeIcal(session.title)}`,
      `DESCRIPTION:${escapeIcal(session.description || session.title)}`,
      `LOCATION:${escapeIcal(locationLabel(session))}`,
      'END:VEVENT', 'END:VCALENDAR',
    ].join('\r\n')
    const blob = new Blob([calContent], { type: 'text/calendar;charset=utf-8' })
    const url  = URL.createObjectURL(blob)
    const a    = document.createElement('a')
    a.href = url
    a.download = `${sessionSlug(session.title)}.ics`
    a.click()
    URL.revokeObjectURL(url)
    setActionMessage('Calendar event downloaded.')
  }

  // ── Derive back link ────────────────────────────────────────────────────────
  // ?from=trainings  → "Back to My Trainings" → /learner/my-trainings
  // normal (Tracks)  → "Back to <cohort title>" → /learner/tracks/:trackId
  //                    or "Back to tracks"       → /learner/tracks

  function getBackLink(session: SessionDetail | null): { to: string; label: string } {
    if (fromTrainings) {
      return { to: `${paths.learner}/my-trainings`, label: 'Back to My Trainings' }
    }
    if (session?.cohort) {
      const id = trackId ?? session.cohort.id
      return {
        to:    `${paths.learner}/tracks/${id}`,
        label: `Back to ${session.cohort.title}`,
      }
    }
    return { to: `${paths.learner}/tracks`, label: 'Back to tracks' }
  }

  // ── Loading / error states ──────────────────────────────────────────────────

  if (state.status === 'loading') {
    return (
      <main className="event-detail">
        <Spinner label="Loading session" />
      </main>
    )
  }

  if (state.status === 'error') {
    const { to, label } = getBackLink(null)
    return (
      <main className="event-detail">
        <Link className="event-detail__back" to={to}>
          <ArrowLeft size={17} /> {label}
        </Link>
        <p className="event-detail__feedback">{state.message}</p>
      </main>
    )
  }

  const { session } = state
  const { to: backTo, label: backLabel } = getBackLink(session)

  return (
    <main className="event-detail">
      <Link className="event-detail__back" to={backTo}>
        <ArrowLeft size={17} />
        {backLabel}
      </Link>

      {session.cohort && (
        <p style={{ fontSize: 'var(--text-meta)', color: 'var(--color-muted)', marginBottom: 'var(--space-1)' }}>
          Part of <strong>{session.cohort.title}</strong>
        </p>
      )}

      <section className="event-detail__hero">
        <div className="event-detail__hero-content">
          <div className="event-detail__badges">
            <span>{session.trainingMode === 'ONLINE' ? 'Online' : 'Classroom'}</span>
            {session.cohort && <span>{session.cohort.title}</span>}
          </div>
          <h1>{session.title}</h1>
          <div className="event-detail__hero-meta">
            <span><CalendarDays size={15} /> {formatDate(session.startAt)}</span>
            <span>
              {session.trainingMode === 'ONLINE' ? <Video size={15} /> : <MapPin size={15} />}
              {session.trainingMode === 'ONLINE'
                ? (session.meetingUrl ? 'Online event' : 'Online — link to be shared')
                : locationLabel(session)}
            </span>
            {session.capacity != null && (
              <span><Users size={15} /> {session.capacity} seats</span>
            )}
          </div>
        </div>

        <div className="event-detail__logo" aria-hidden="true">
          <BookOpen size={96} strokeWidth={1.2} />
          <span>{decorationLabel(session.title)}</span>
        </div>
      </section>

      <div className="event-detail__grid">
        <section className="event-detail__about">
          <h2>About this session</h2>
          <p className="event-detail__description">
            {session.description || `Details for ${session.title} will be shared here.`}
          </p>

          <div className="event-detail__facts">
            <div className="event-detail__fact">
              <span className="event-detail__fact-icon"><CalendarDays size={17} /></span>
              <div>
                <span>When</span>
                <strong>{formatDate(session.startAt)}</strong>
              </div>
            </div>
            <div className="event-detail__fact">
              <span className="event-detail__fact-icon">
                {session.trainingMode === 'ONLINE' ? <Video size={17} /> : <MapPin size={17} />}
              </span>
              <div>
                <span>{session.trainingMode === 'ONLINE' ? 'Join via' : 'Location'}</span>
                <strong>
                  {session.trainingMode === 'ONLINE'
                    ? (session.meetingUrl ? 'Online meeting link' : 'Link to be shared')
                    : locationLabel(session)}
                </strong>
              </div>
            </div>
            <div className="event-detail__fact">
              <span className="event-detail__fact-icon"><Users size={17} /></span>
              <div>
                <span>Capacity</span>
                <strong>{session.capacity != null ? `${session.capacity} seats` : 'Open'}</strong>
              </div>
            </div>
          </div>
        </section>

        <aside className="event-detail__sidebar">
          <section className="event-detail__actions">
            <div className="event-detail__registered" style={{ cursor: 'default' }}>
              <CheckCircle2 size={16} />
              {session.status === 'COMPLETED' ? 'Session completed'
               : session.status === 'ONGOING'  ? 'Session in progress'
               : 'Session scheduled'}
            </div>

            <button className="event-detail__action-button" onClick={() => addToCalendar(session)}>
              <CalendarDays size={15} /> Add to calendar
            </button>

            {session.trainingMode === 'ONLINE' && session.meetingUrl && (
              <button
                className="event-detail__action-button"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(session.meetingUrl!)
                    setActionMessage('Join link copied.')
                  } catch {
                    setActionMessage('Could not copy. Link: ' + session.meetingUrl)
                  }
                }}
              >
                <Link2 size={15} /> Copy join link
              </button>
            )}
            {actionMessage && (
              <p className="event-detail__notice" role="status">{actionMessage}</p>
            )}
          </section>

          <section className="event-detail__materials">
            <div className="event-detail__panel-heading">
              <h2>Materials</h2>
              <span>{session.materials.length} item{session.materials.length !== 1 ? 's' : ''}</span>
            </div>
            {session.materials.length === 0 && (
              <p style={{ color: 'var(--color-muted)', fontSize: 'var(--text-control)' }}>
                No materials available yet.
              </p>
            )}
            {session.materials.map(material => (
              <div className="event-detail__material" key={material.id}>
                <span className={`event-detail__material-icon${material.materialType === 'LINK' ? ' event-detail__material-icon--link' : ''}`}>
                  {MATERIAL_ICON[material.materialType]}
                </span>
                <div>
                  <strong>{material.title}</strong>
                  <span>{material.materialType}</span>
                </div>
                <a
                  href={material.materialUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', padding: '6px 8px', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-control)', background: 'var(--color-surface)', fontSize: 'var(--text-control)', fontWeight: 'var(--weight-semibold)', textDecoration: 'none', color: 'var(--color-text)' }}
                >
                  {material.materialType === 'LINK' || material.materialType === 'VIDEO'
                    ? <><ExternalLink size={14} /> Open</>
                    : <><Download size={14} /> Get</>}
                </a>
              </div>
            ))}
          </section>

          {session.cohort && (
            <section className="event-detail__source">
              <h2>Part of track</h2>
              <p>{session.cohort.description}</p>
              <Link
                to={`${paths.learner}/tracks/${session.cohort.id}`}
                style={{ fontSize: 'var(--text-meta)', color: 'var(--color-primary)', textDecoration: 'none' }}
              >
                View full track →
              </Link>
            </section>
          )}
        </aside>
      </div>
    </main>
  )
}
