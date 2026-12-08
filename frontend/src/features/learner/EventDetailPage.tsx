import { useEffect, useState } from 'react'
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
import './event-detail.css'

interface TrainerInfo {
  id: number
  name: string
  email: string
}

interface LocationInfo {
  id: number
  name: string
  city: string
}

interface EventDetail {
  eventId: number
  title: string
  description: string
  trainingMode: 'ONLINE' | 'OFFLINE'
  startAt: string
  endAt: string
  durationHours: number
  status: string
  progressStatus: string
  trainer: TrainerInfo
  location: LocationInfo | null
  venue: string | null
}

type PageState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ok'; event: EventDetail }

const MOCK_ATTENDEES = '42 of 60 people'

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
  const [registered, setRegistered] = useState(false)
  const [registrationStatusMessage, setRegistrationStatusMessage] = useState<string | null>(null)
  const [enrolling, setEnrolling] = useState(false)
  const [enrollError, setEnrollError] = useState<string | null>(null)
  const [actionMessage, setActionMessage] = useState<string | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    if (!eventId) {
      setState({ status: 'error', message: 'Event not found.' })
      return () => controller.abort()
    }

    setState({ status: 'loading' })
    setRegistered(false)
    setRegistrationStatusMessage(null)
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
        void api.get<{ message: string; data: { eventId: number }[] }>('/learner/events', {
          signal: controller.signal,
        })
          .then(enrolledRes => {
            if (!controller.signal.aborted) {
              setRegistered(enrolledRes.data.data.some(item => String(item.eventId) === eventId))
            }
          })
          .catch(() => {
            if (!controller.signal.aborted) {
              setRegistrationStatusMessage('Registration status is temporarily unavailable.')
            }
          })
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setState({ status: 'error', message: 'Event not found.' })
        }
      })

    return () => controller.abort()
  }, [eventId])

  async function handleEnroll() {
    if (!eventId || registered) return
    setEnrolling(true)
    setEnrollError(null)
    try {
      await api.post<{ message: string }>(`/learner/events/${eventId}/enroll`)
      setRegistered(true)
    } catch (err: unknown) {
      const message =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ??
        'Registration failed. Please try again.'
      setEnrollError(message)
    } finally {
      setEnrolling(false)
    }
  }

  async function copyEventLink() {
    try {
      await navigator.clipboard.writeText(window.location.href)
      setActionMessage('Event link copied.')
    } catch {
      setActionMessage('Clipboard access is unavailable. You can copy the link from your address bar.')
    }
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
        <p className="event-detail__feedback">Loading event…</p>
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
  const meetingMethod = event.trainingMode === 'ONLINE'
    ? event.venue || 'Google Meet'
    : eventLocation(event)
  const materials = [
    { title: `${event.title} — key announcements.pdf`, detail: '3.8 MB', action: 'Get' },
    { title: `${event.title} session catalog`, detail: `${eventSlug(event.title)}.events.com`, action: 'Open' },
  ]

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
            <span>From team inbox</span>
          </div>
          <h1>{event.title}</h1>
          <div className="event-detail__hero-meta">
            <span><CalendarDays size={15} /> {formatEventDate(event.startAt)}</span>
            <span>
              {event.trainingMode === 'ONLINE' ? <Video size={15} /> : <MapPin size={15} />}
              {meetingMethod}
            </span>
            <span><Users size={15} /> {MOCK_ATTENDEES}</span>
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
                <strong>{meetingMethod}</strong>
              </div>
            </div>
            <div className="event-detail__fact">
              <span className="event-detail__fact-icon"><Users size={17} /></span>
              <div>
                <span>Registered</span>
                <strong>{MOCK_ATTENDEES}</strong>
              </div>
            </div>
          </div>
        </section>

        <aside className="event-detail__sidebar">
          <section className="event-detail__actions">
            <button
              className={registered ? 'event-detail__registered' : 'event-detail__register'}
              onClick={handleEnroll}
              disabled={registered || enrolling}
            >
              {registered ? "You're registered" : enrolling ? 'Registering…' : 'Register for event'}
              {registered && <CheckCircle2 size={16} />}
            </button>
            {enrollError && <p className="event-detail__error" role="alert">{enrollError}</p>}
            {registrationStatusMessage && (
              <p className="event-detail__notice" role="status">{registrationStatusMessage}</p>
            )}
            <button className="event-detail__action-button" onClick={() => addToCalendar(event)}>
              <CalendarDays size={15} /> Add to calendar
            </button>
            <button className="event-detail__action-button" onClick={() => void copyEventLink()}>
              <Link2 size={15} /> Copy join link
            </button>
            {actionMessage && <p className="event-detail__notice" role="status">{actionMessage}</p>}
          </section>

          <section className="event-detail__materials">
            <div className="event-detail__panel-heading">
              <h2>Materials</h2>
              <span>2 items</span>
            </div>
            {materials.map((material, index) => (
              <div className="event-detail__material" key={material.title}>
                <span className={index === 0 ? 'event-detail__material-icon' : 'event-detail__material-icon event-detail__material-icon--link'}>
                  {index === 0 ? <Download size={15} /> : <Link2 size={15} />}
                </span>
                <div>
                  <strong>{material.title}</strong>
                  <span>{material.detail}</span>
                </div>
                <button
                  type="button"
                  aria-label={`${material.action} ${material.title}`}
                  onClick={() => setActionMessage('Event materials will be available when resource links are connected.')}
                >
                  {material.action === 'Get' ? <Download size={14} /> : <ExternalLink size={14} />}
                  {material.action}
                </button>
              </div>
            ))}
          </section>

          <section className="event-detail__source">
            <h2>Source</h2>
            <p>This event was pulled from your team inbox and published for the team.</p>
            <span>Team inbox</span>
          </section>
        </aside>
      </div>
    </main>
  )
}
