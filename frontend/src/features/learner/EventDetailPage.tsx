import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import {
  ArrowLeft,
  Bookmark,
  BookmarkCheck,
  CalendarDays,
  CheckCircle2,
  Clock3,
  PlayCircle,
  Star,
  BookOpen,
  Award,
  ChevronDown,
  MapPin,
  User,
} from 'lucide-react'
import { api } from '@/services/api'
import './course-detail.css'

interface TrainerInfo { id: number; name: string; email: string }
interface LocationInfo { id: number; name: string; city: string }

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

function decorationLabel(title: string): string {
  const stopWords = new Set(['and', 'the', 'for', 'with', '&', 'to', 'of', 'in', 'a', 'an'])
  const word = title
    .split(/[\s&]+/)
    .find(w => w.length > 2 && !stopWords.has(w.toLowerCase()))
  return (word ?? title.split(' ')[0] ?? 'EVENT').toUpperCase()
}

function formatDate(dateStr: string): string {
  const d = new Date(dateStr)
  if (Number.isNaN(d.getTime())) return dateStr
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(d)
}

/** Show a single date if start and end fall on the same calendar day. */
function formatDateRange(startStr: string, endStr: string): string {
  const start = formatDate(startStr)
  const end = formatDate(endStr)
  return start === end ? start : `${start} → ${end}`
}

function categoryLabel(mode: string, location: LocationInfo | null) {
  if (mode === 'ONLINE') return 'ONLINE EVENT'
  return location ? `${location.city.toUpperCase()} · CLASSROOM` : 'CLASSROOM EVENT'
}

const progressLabel: Record<string, string> = {
  NOT_STARTED: 'Not Started',
  IN_PROGRESS: 'In Progress',
  COMPLETED: 'Completed',
}

export function EventDetailPage() {
  const { eventId } = useParams<{ eventId: string }>()
  const navigate = useNavigate()
  const [state, setState] = useState<PageState>({ status: 'loading' })
  const [saved, setSaved] = useState(false)
  const [expanded, setExpanded] = useState(true)
  const [enrolling, setEnrolling] = useState(false)
  const [enrollMessage, setEnrollMessage] = useState<string | null>(null)

  useEffect(() => {
    if (!eventId) return
    setState({ status: 'loading' })

    api.get<{ message: string; data: EventDetail }>(`/events/${eventId}`)
      .then(eventRes => {
        setState({ status: 'ok', event: eventRes.data.data })
        // Check enrollment status separately — don't block the page on failure
        api.get<{ message: string; data: { eventId: number }[] }>('/learner/events')
          .then(enrolledRes => {
            const alreadyEnrolled = enrolledRes.data.data.some(
              e => String(e.eventId) === eventId
            )
            if (alreadyEnrolled) setEnrollMessage('You are already enrolled in this event')
          })
          .catch(() => { /* enrollment check failed silently — user can still see the page */ })
      })
      .catch(() => setState({ status: 'error', message: 'Event not found.' }))
  }, [eventId])

  async function handleEnroll() {
    if (!eventId) return
    setEnrolling(true)
    setEnrollMessage(null)
    try {
      const res = await api.post<{ message: string }>(`/learner/events/${eventId}/enroll`)
      setEnrollMessage(res.data.message)
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ??
        'Enrollment failed. Please try again.'
      setEnrollMessage(msg)
    } finally {
      setEnrolling(false)
    }
  }

  if (state.status === 'loading') {
    return (
      <main className="course-detail">
        <p style={{ color: 'var(--color-text-secondary)' }}>Loading event…</p>
      </main>
    )
  }

  if (state.status === 'error') {
    return (
      <main className="course-detail">
        <button className="course-back" onClick={() => navigate(-1)}>
          <ArrowLeft size={17} /> Back to events
        </button>
        <p style={{ color: 'var(--color-text-secondary)' }}>{state.message}</p>
      </main>
    )
  }

  const { event } = state

  return (
    <main className="course-detail">
      <button className="course-back" onClick={() => navigate(-1)}>
        <ArrowLeft size={17} />
        Back to events
      </button>

      <section className="course-hero">
        <div className="course-hero__content">
          <span className="course-category">
            {categoryLabel(event.trainingMode, event.location)}
          </span>

          <h1>{event.title}</h1>

          {event.description && (
            <p className="course-hero__description">{event.description}</p>
          )}

          <div className="course-meta">
            <span><CalendarDays size={16} /> {formatDateRange(event.startAt, event.endAt)}</span>
            <span><Clock3 size={16} /> {event.durationHours} Hours</span>
            <span><Award size={16} /> {progressLabel[event.progressStatus] ?? event.progressStatus}</span>
            <span><Star size={16} fill="currentColor" /> 4.9 Rating</span>
          </div>

          <div className="course-hero__actions">
            {enrollMessage ? (
              <button className="course-primary-button" disabled style={{ opacity: 0.85 }}>
                <CheckCircle2 size={18} />
                {enrollMessage}
              </button>
            ) : (
              <button
                className="course-primary-button"
                onClick={handleEnroll}
                disabled={enrolling}
              >
                <PlayCircle size={18} />
                {enrolling ? 'Enrolling…' : 'Enroll now'}
              </button>
            )}

            <button
              className="course-save-button"
              onClick={() => setSaved(p => !p)}
              type="button"
            >
              {saved ? <BookmarkCheck size={18} /> : <Bookmark size={18} />}
              {saved ? 'Saved' : 'Add to My List'}
            </button>
          </div>
        </div>

        <div className="course-hero__decoration" aria-hidden="true">
          <BookOpen size={112} strokeWidth={1} />
          <span>{decorationLabel(event.title)}</span>
        </div>
      </section>

      <div className="course-detail__grid">
        <section className="course-modules" id="event-details">
          <div className="course-section-heading">
            <div>
              <h2>Event Details</h2>
              <p>Schedule and venue information for this event.</p>
            </div>
          </div>

          <div className="course-module-card">
            <button
              className="course-module-card__header"
              onClick={() => setExpanded(p => !p)}
              aria-expanded={expanded}
            >
              <div>
                <h3>Event Schedule</h3>
              </div>
              <ChevronDown
                size={20}
                className={expanded ? 'course-chevron course-chevron--open' : 'course-chevron'}
              />
            </button>

            {expanded && (
              <div className="course-module-list">
                <div className="course-module">
                  <div className="course-module__icon">
                    {event.status === 'COMPLETED'
                      ? <CheckCircle2 size={21} />
                      : <PlayCircle size={21} />}
                  </div>
                  <div className="course-module__info">
                    <h4>{event.title}</h4>
                    <span>
                      <Clock3 size={13} />
                      {' '}{new Date(event.startAt).toLocaleDateString('en-IN', {
                        day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit'
                      })}
                      {event.venue && <> · {event.venue}</>}
                    </span>
                  </div>
                  <span className="course-module__status">
                    {event.status === 'COMPLETED' ? 'Completed'
                      : event.status === 'ONGOING' ? 'Ongoing'
                      : 'Scheduled'}
                  </span>
                </div>
              </div>
            )}
          </div>
        </section>

        <aside className="course-skills">
          <h2>Skills You'll Gain</h2>
          <p>Key skills covered in this event.</p>

          <div className="course-skills__list">
            {[
              'Core concepts & fundamentals',
              'Hands-on practical application',
              'Industry-standard practices',
              'Problem solving techniques',
              'Team collaboration',
              'Project delivery',
            ].map(skill => (
              <span key={skill}>
                <CheckCircle2 size={16} />
                {skill}
              </span>
            ))}
          </div>

          <div className="course-skills__note">
            <User size={22} />
            <div>
              <strong>{event.trainer.name}</strong>
              <p>{event.trainer.email}</p>
            </div>
          </div>

          {event.location && (
            <div className="course-skills__note">
              <MapPin size={22} />
              <div>
                <strong>{event.location.name}</strong>
                <p>{event.location.city}</p>
              </div>
            </div>
          )}

          <div className="course-skills__note">
            <Award size={22} />
            <div>
              <strong>{event.durationHours} hours total</strong>
            </div>
          </div>
        </aside>
      </div>
    </main>
  )
}
