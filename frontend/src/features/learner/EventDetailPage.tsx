import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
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
import './event-detail.css'

interface TrainerInfo {
  id: number
  name: string
  email: string | null
}

interface LocationInfo {
  id: number
  name: string
  city: string
}

interface MaterialInfo {
  id: number
  title: string
  materialUrl: string
  materialType: 'DOCUMENT' | 'SLIDE' | 'VIDEO' | 'LINK'
  sortOrder: number
}

interface EventDetail {
  eventId: number
  title: string
  description: string
  trainingMode: 'ONLINE' | 'OFFLINE'
  startAt: string
  endAt: string
  durationHours: number
  capacity: number | null
  status: string
  progressStatus: string
  trainer: TrainerInfo
  location: LocationInfo | null
  venue: string | null
  meetingUrl: string | null
  materials: MaterialInfo[]
  registered: boolean
  registrationOpen: boolean
  confirmedRegistrations: number
  remainingSeats: number | null
}

type PageState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ok'; event: EventDetail }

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
  return (word ?? title.split(' ')[0] ?? 'EVENT').toUpperCase()
}

function formatEventDate(dateStr: string): string {
  const date = new Date(dateStr)
  if (Number.isNaN(date.getTime())) return dateStr

  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date)
}

function formatCalendarDate(dateStr: string): string {
  return new Date(dateStr).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')
}

function escapeCalendarText(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;')
}

function eventSlug(title: string): string {
  return title.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'event'
}

function eventLocation(event: EventDetail): string {
  if (event.venue) return event.venue
  if (event.location) return `${event.location.name}, ${event.location.city}`
  return event.trainingMode === 'ONLINE' ? 'Google Meet' : 'Venue details to be confirmed'
}

export function EventDetailPage() {
  const { eventId } = useParams<{ eventId: string }>()
  const navigate = useNavigate()
  const [state, setState] = useState<PageState>({ status: 'loading' })
  const request = useRef<AbortController | null>(null)
  const [enrolling, setEnrolling] = useState(false)
  const [enrollError, setEnrollError] = useState<string | null>(null)
  const [actionMessage, setActionMessage] = useState<string | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    request.current = controller
    if (!eventId) {
      setState({ status: 'error', message: 'Event not found.' })
      return () => controller.abort()
    }

    setState({ status: 'loading' })
    setEnrolling(false)
    setEnrollError(null)
    setActionMessage(null)

    api.get<{ message: string; data: EventDetail }>(`/events/${eventId}`, {
      signal: controller.signal,
    })
      .then(eventRes => {
        const event = eventRes.data.data
        if (controller.signal.aborted) return
        if (String(event.eventId) !== eventId) {
          setState({ status: 'error', message: 'The requested event could not be found.' })
          return
        }

        setState({ status: 'ok', event })
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setState({ status: 'error', message: 'Event not found.' })
        }
      })

    return () => controller.abort()
  }, [eventId])

  async function handleEnroll() {
    const signal = request.current?.signal
    if (!eventId || !signal || signal.aborted || enrolling || state.status !== 'ok') return
    const current = state.event
    if (current.registered || !current.registrationOpen || current.remainingSeats === 0) return
    setEnrolling(true)
    setEnrollError(null)
    try {
      await api.post(`/learner/events/${eventId}/enroll`, undefined, { signal })
      if (!signal.aborted) {
        setState({ status: 'ok', event: { ...current, registered: true,
          confirmedRegistrations: current.confirmedRegistrations + 1,
          remainingSeats: current.remainingSeats === null ? null : current.remainingSeats - 1 } })
      }
    } catch (err: unknown) {
      if (!signal.aborted) {
        const message = (err as { response?: { data?: { message?: string } } })?.response?.data?.message
        setEnrollError(message ?? 'Registration failed. Please try again.')
      }
    }
    if (!signal.aborted) {
      try {
        const { data } = await api.get<{ data: EventDetail }>(`/events/${eventId}`, { signal })
        if (!signal.aborted) {
          if (data.data.registered) setEnrollError(null)
          setState({ status: 'ok', event: data.data })
        }
      } catch { /* Keep the last confirmed registration state until the page can refresh. */ }
    }
    if (!signal.aborted) setEnrolling(false)
  }

  function addToCalendar(event: EventDetail) {
    const description = event.description || `Join ${event.title}`
    const calendarContent = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Deloitte//Learner Events//EN',
      'BEGIN:VEVENT',
      `UID:${event.eventId}@lms`,
      `DTSTAMP:${formatCalendarDate(new Date().toISOString())}`,
      `DTSTART:${formatCalendarDate(event.startAt)}`,
      `DTEND:${formatCalendarDate(event.endAt)}`,
      `SUMMARY:${escapeCalendarText(event.title)}`,
      `DESCRIPTION:${escapeCalendarText(description)}`,
      `LOCATION:${escapeCalendarText(eventLocation(event))}`,
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n')
    const file = new Blob([calendarContent], { type: 'text/calendar;charset=utf-8' })
    const url = URL.createObjectURL(file)
    const link = document.createElement('a')
    link.href = url
    link.download = `${eventSlug(event.title)}.ics`
    link.click()
    URL.revokeObjectURL(url)
    setActionMessage('Calendar event downloaded.')
  }

  if (state.status === 'loading') {
    return (
      <main className="event-detail">
        <Spinner label="Loading event" />
      </main>
    )
  }

  if (state.status === 'error') {
    return (
      <main className="event-detail">
        <button className="event-detail__back" onClick={() => navigate(-1)}>
          <ArrowLeft size={17} /> Back to events
        </button>
        <p className="event-detail__feedback">{state.message}</p>
      </main>
    )
  }

  const { event } = state
  const { registered, registrationOpen, remainingSeats } = event
  const registerLabel = !registrationOpen ? 'Registration closed' : remainingSeats === 0 ? 'Event is full' : 'Register for event'

  return (
    <main className="event-detail">
      <button className="event-detail__back" onClick={() => navigate(-1)}>
        <ArrowLeft size={17} />
        Back to events
      </button>

      <section className="event-detail__hero">
        <div className="event-detail__hero-content">
          <div className="event-detail__badges">
            <span>{event.trainingMode === 'ONLINE' ? 'Online' : 'Classroom'}</span>
          </div>
          <h1>{event.title}</h1>
          <div className="event-detail__hero-meta">
            <span><CalendarDays size={15} /> {formatEventDate(event.startAt)}</span>
            <span>
              {event.trainingMode === 'ONLINE' ? <Video size={15} /> : <MapPin size={15} />}
              {event.trainingMode === 'ONLINE'
                ? 'Online event'
                : eventLocation(event)}
            </span>
            {remainingSeats !== null && <span><Users size={15} /> {remainingSeats} seats left</span>}
          </div>
        </div>

        <div className="event-detail__logo" aria-hidden="true">
          <BookOpen size={96} strokeWidth={1.2} />
          <span>{decorationLabel(event.title)}</span>
        </div>
      </section>

      <div className="event-detail__grid">
        <section className="event-detail__about">
          <h2>About this session</h2>
          <p className="event-detail__description">
            {event.description || `Join us for ${event.title}. Event details and resources will be shared here.`}
          </p>

          <div className="event-detail__facts">
            <div className="event-detail__fact">
              <span className="event-detail__fact-icon"><CalendarDays size={17} /></span>
              <div>
                <span>When</span>
                <strong>{formatEventDate(event.startAt)}</strong>
              </div>
            </div>
            <div className="event-detail__fact">
              <span className="event-detail__fact-icon">
                {event.trainingMode === 'ONLINE' ? <Video size={17} /> : <MapPin size={17} />}
              </span>
              <div>
                <span>{event.trainingMode === 'ONLINE' ? 'Join via' : 'Location'}</span>
                <strong>
                  {event.trainingMode === 'ONLINE'
                    ? (registered ? 'Online meeting link' : 'Link available after registration')
                    : eventLocation(event)}
                </strong>
              </div>
            </div>
            <div className="event-detail__fact">
              <span className="event-detail__fact-icon"><Users size={17} /></span>
              <div>
                <span>Capacity</span>
                <strong>{event.confirmedRegistrations} registered{event.capacity !== null ? ` of ${event.capacity}` : ''}</strong>
              </div>
            </div>
          </div>
        </section>

        <aside className="event-detail__sidebar">
          <section className="event-detail__actions">
            <button
              className={registered ? 'event-detail__registered' : 'event-detail__register'}
              onClick={handleEnroll}
              disabled={registered || enrolling || !registrationOpen || remainingSeats === 0}
            >
              {registered ? "You're registered" : enrolling ? <Spinner label="Registering" inline /> : registerLabel}
              {registered && <CheckCircle2 size={16} />}
            </button>
            {enrollError && <p className="event-detail__error" role="alert">{enrollError}</p>}
            <button className="event-detail__action-button" onClick={() => addToCalendar(event)}>
              <CalendarDays size={15} /> Add to calendar
            </button>
            {event.trainingMode === 'ONLINE' && event.meetingUrl && (
              <button
                className="event-detail__action-button"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(event.meetingUrl!)
                    setActionMessage('Join link copied.')
                  } catch {
                    setActionMessage('Could not copy. Link: ' + event.meetingUrl)
                  }
                }}
              >
                <Link2 size={15} /> Copy join link
              </button>
            )}
            {actionMessage && <p className="event-detail__notice" role="status">{actionMessage}</p>}
          </section>

          <section className="event-detail__materials">
            <div className="event-detail__panel-heading">
              <h2>Materials</h2>
              <span>{event.materials.length} item{event.materials.length !== 1 ? 's' : ''}</span>
            </div>
            {event.materials.length === 0 && (
              <p style={{ color: 'var(--color-muted)', fontSize: 'var(--text-control)' }}>
                {registered ? 'No materials available yet.' : 'Materials are available to registered learners.'}
              </p>
            )}
            {event.materials.map(material => (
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

        </aside>
      </div>
    </main>
  )
}
