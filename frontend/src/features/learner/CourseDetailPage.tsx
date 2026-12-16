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
import { Spinner } from '@/components/ui'
import './course-detail.css'

interface TrainerInfo { id: number; name: string; email: string }
interface LocationInfo { id: number; name: string; city: string }

interface CourseDetail {
  id: number
  title: string
  description: string
  trainingMode: 'ONLINE' | 'OFFLINE'
  startDate: string
  endDate: string
  durationHours: number
  status: string
  progressStatus: string
  trainer: TrainerInfo
  location: LocationInfo | null
}

interface SessionItem {
  sessionId: number
  title: string
  venue: string | null
  startAt: string
  endAt: string
  capacity: number
  status: string
}

type PageState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ok'; course: CourseDetail }

function decorationLabel(title: string): string {
  const stopWords = new Set(['and', 'the', 'for', 'with', '&', 'to', 'of', 'in', 'a', 'an'])
  const word = title
    .split(/[\s&]+/)
    .find(w => w.length > 2 && !stopWords.has(w.toLowerCase()))
  return (word ?? title.split(' ')[0] ?? 'LEARN').toUpperCase()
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

function categoryLabel(mode: string, location: LocationInfo | null) {
  if (mode === 'ONLINE') return 'ONLINE TRAINING'
  return location ? `${location.city.toUpperCase()} · CLASSROOM` : 'CLASSROOM TRAINING'
}

const progressLabel: Record<string, string> = {
  NOT_STARTED: 'Not Started',
  IN_PROGRESS: 'In Progress',
  COMPLETED: 'Completed',
}

export function CourseDetailPage() {
  const { courseId } = useParams<{ courseId: string }>()
  const navigate = useNavigate()
  const [state, setState] = useState<PageState>({ status: 'loading' })
  const [sessions, setSessions] = useState<SessionItem[]>([])
  const [saved, setSaved] = useState(false)
  const [expanded, setExpanded] = useState(true)
  const [enrolling, setEnrolling] = useState(false)
  const [enrollMessage, setEnrollMessage] = useState<string | null>(null)

  useEffect(() => {
    if (!courseId) return
    setState({ status: 'loading' })

    Promise.all([
      api.get<{ message: string; data: CourseDetail }>(`/courses/${courseId}`),
      api.get<{ message: string; data: { courseId: number }[] }>('/learner/my-courses'),
      api.get<{ message: string; data: SessionItem[] }>(`/courses/${courseId}/sessions`),
    ])
      .then(([courseRes, enrolledRes, sessionsRes]) => {
        const alreadyEnrolled = enrolledRes.data.data.some(e => String(e.courseId) === courseId)
        if (alreadyEnrolled) setEnrollMessage('You are already enrolled in this course')
        setSessions(sessionsRes.data.data)
        setState({ status: 'ok', course: courseRes.data.data })
      })
      .catch(() => setState({ status: 'error', message: 'Course not found.' }))
  }, [courseId])

  async function handleEnroll() {
    if (!courseId) return
    setEnrolling(true)
    setEnrollMessage(null)
    try {
      const res = await api.post<{ message: string }>(`/learner/courses/${courseId}/enroll`)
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
        <Spinner label="Loading course" />
      </main>
    )
  }

  if (state.status === 'error') {
    return (
      <main className="course-detail">
        <button className="course-back" onClick={() => navigate(-1)}>
          <ArrowLeft size={17} /> Back to courses
        </button>
        <p style={{ color: 'var(--color-text-secondary)' }}>{state.message}</p>
      </main>
    )
  }

  const { course } = state
  const progressPct = course.progressStatus === 'COMPLETED' ? 100
    : course.progressStatus === 'IN_PROGRESS' ? 35
    : 0
  const completedModules = Math.round((progressPct / 100) * 6)
  const totalModules = 6

  return (
    <main className="course-detail">
      <button className="course-back" onClick={() => navigate(-1)}>
        <ArrowLeft size={17} />
        Back to courses
      </button>

      <section className="course-hero">
        <div className="course-hero__content">
          <span className="course-category">
            {categoryLabel(course.trainingMode, course.location)}
          </span>

          <h1>{course.title}</h1>

          {course.description && (
            <p className="course-hero__description">{course.description}</p>
          )}

          <div className="course-meta">
            <span><CalendarDays size={16} /> {formatDate(course.startDate)} → {formatDate(course.endDate)}</span>
            <span><Clock3 size={16} /> {course.durationHours} Hours</span>
            <span><Award size={16} /> {progressLabel[course.progressStatus] ?? course.progressStatus}</span>
            <span><Star size={16} fill="currentColor" /> 4.9 Rating</span>
          </div>

          {course.progressStatus !== 'NOT_STARTED' && (
            <div className="course-progress">
              <div className="course-progress__heading">
                <span>Your learning progress</span>
                <strong>{progressPct}%</strong>
              </div>
              <div className="course-progress__track">
                <div style={{ width: `${progressPct}%` }} />
              </div>
              <small>{completedModules} of {totalModules} modules completed</small>
            </div>
          )}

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
                {enrolling ? <Spinner label="Enrolling" inline /> : 'Enroll now'}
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
          <span>{decorationLabel(course.title)}</span>
        </div>
      </section>

      <div className="course-detail__grid">
        <section className="course-modules" id="course-modules">
          <div className="course-section-heading">
            <div>
              <h2>Course Content</h2>
              <p>Explore the modules included in this course.</p>
            </div>
            <span>{sessions.length} Session{sessions.length === 1 ? '' : 's'}</span>
          </div>

          <div className="course-module-card">
            <button
              className="course-module-card__header"
              onClick={() => setExpanded(p => !p)}
              aria-expanded={expanded}
            >
              <div>
                <h3>Course Curriculum</h3>
              </div>
              <ChevronDown
                size={20}
                className={expanded ? 'course-chevron course-chevron--open' : 'course-chevron'}
              />
            </button>

            {expanded && (
              <div className="course-module-list">
                {sessions.length === 0 ? (
                  <div className="course-module">
                    <p style={{ color: 'var(--color-text-secondary)', fontSize: 'var(--text-control)' }}>
                      No sessions scheduled yet.
                    </p>
                  </div>
                ) : sessions.map((session, i) => {
                  const done = session.status === 'COMPLETED'
                  const ongoing = session.status === 'ONGOING'
                  const dateStr = new Date(session.startAt).toLocaleDateString('en-IN', {
                    day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit'
                  })
                  return (
                    <div className="course-module" key={session.sessionId}>
                      <div className="course-module__icon">
                        {done ? <CheckCircle2 size={21} /> : <PlayCircle size={21} />}
                      </div>
                      <div className="course-module__info">
                        <h4>{i + 1}. {session.title}</h4>
                        <span>
                          <Clock3 size={13} /> {dateStr}
                          {session.venue && <> · {session.venue}</>}
                        </span>
                      </div>
                      <span className={done
                        ? 'course-module__status course-module__status--done'
                        : ongoing ? 'course-module__status' : 'course-module__status'}>
                        {done ? 'Completed' : ongoing ? 'Ongoing' : 'Scheduled'}
                      </span>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </section>

        <aside className="course-skills">
          <h2>Skills You'll Gain</h2>
          <p>Key skills covered in this learning journey.</p>

          <div className="course-skills__list">
            {['Core concepts & fundamentals', 'Hands-on practical application',
              'Industry-standard practices', 'Problem solving techniques',
              'Team collaboration', 'Project delivery'].map(skill => (
              <span key={skill}>
                <CheckCircle2 size={16} />
                {skill}
              </span>
            ))}
          </div>

          <div className="course-skills__note">
            <User size={22} />
            <div>
              <strong>{course.trainer.name}</strong>
              <p>{course.trainer.email}</p>
            </div>
          </div>

          {course.location && (
            <div className="course-skills__note">
              <MapPin size={22} />
              <div>
                <strong>{course.location.name}</strong>
                <p>{course.location.city}</p>
              </div>
            </div>
          )}

          <div className="course-skills__note">
            <Award size={22} />
            <div>
              <strong>{course.durationHours} hours total</strong>
            </div>
          </div>
        </aside>
      </div>
    </main>
  )
}
