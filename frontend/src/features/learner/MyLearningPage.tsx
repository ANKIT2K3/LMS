import { useEffect, useMemo, useState } from 'react'
import { Search } from 'lucide-react'
import axios from 'axios'

import { paths } from '@/app/paths'
import { api } from '@/services/api'
import type { TrainingMode } from '@/services/courseService'
import { Badge, ButtonLink, Card, CardBody, CardHeader } from '@/components/ui'

import './my-learning.css'

// ── Types ────────────────────────────────────────────────────────────

interface SessionLocation {
  name: string
  city?: string
}

export interface LearningSession {
  id: string
  courseId: number
  title: string
  courseTitle: string
  startsAt: string
  trainingMode: TrainingMode
  location: SessionLocation | null
}

/** Shape returned by both /learner/sessions/upcoming and /courses/{id}/sessions */
interface ApiSession {
  sessionId: number
  title: string
  venue: string | null
  startAt: string
  endAt: string
  capacity: number
  status: 'SCHEDULED' | 'ONGOING' | 'COMPLETED' | 'CANCELLED'
  course: {
    id: number
    title: string
    trainingMode: TrainingMode
    location: { id: number; name: string; city: string } | null
  }
}

interface EnrolledCourse {
  id: number          // course id (note: not courseId — API returns `id`)
  courseId?: number   // older shape fallback
  title: string
  trainingMode: TrainingMode
  location: { id: number; name: string; city: string } | null
}

type PageState = 'loading' | 'error' | 'ok'

// ── Mappers ───────────────────────────────────────────────────────────

function mapApiSession(s: ApiSession): LearningSession {
  return {
    id: String(s.sessionId),
    courseId: s.course.id,
    title: s.title,
    courseTitle: s.course.title,
    startsAt: s.startAt,
    trainingMode: s.course.trainingMode,
    location: s.course.location
      ? { name: s.course.location.name, city: s.course.location.city }
      : null,
  }
}

// ── Helpers ───────────────────────────────────────────────────────────

function formatSessionSchedule(session: LearningSession): string {
  const date = new Date(session.startsAt)

  if (Number.isNaN(date.getTime())) {
    return session.trainingMode === 'ONLINE'
      ? 'Date and time to be announced · Online'
      : `Date and time to be announced · ${session.location?.name ?? 'Location to be announced'}`
  }

  const dateLabel = new Intl.DateTimeFormat('en-US', {
    day: 'numeric',
    month: 'short',
  }).format(date)

  const timeLabel = new Intl.DateTimeFormat('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).format(date)

  const locationLabel =
    session.trainingMode === 'ONLINE'
      ? 'Online'
      : session.location?.name ?? 'Location to be announced'

  return `${dateLabel} · ${timeLabel} · ${locationLabel}`
}

function matchesSearch(session: LearningSession, query: string): boolean {
  if (!query) return true

  const modeText =
    session.trainingMode === 'ONLINE'
      ? 'virtual online'
      : 'in person offline classroom'

  const searchableText = [
    session.title,
    session.courseTitle,
    modeText,
    session.location?.name ?? '',
    session.location?.city ?? '',
    formatSessionSchedule(session),
  ]
    .join(' ')
    .toLowerCase()

  return searchableText.includes(query)
}

// ── Page component ────────────────────────────────────────────────────

export function MyLearningPage() {
  const [searchTerm, setSearchTerm] = useState('')
  const [pageState, setPageState] = useState<PageState>('loading')
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [upcoming, setUpcoming] = useState<LearningSession[]>([])
  const [completed, setCompleted] = useState<LearningSession[]>([])

  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller

    async function load() {
      try {
        // 1. Fetch upcoming sessions and enrolled courses in parallel
        const [upcomingRes, enrolledRes] = await Promise.all([
          api.get<{ message: string; data: ApiSession[] }>(
            '/learner/sessions/upcoming',
            { signal },
          ),
          api.get<{ message: string; data: EnrolledCourse[] }>(
            '/learner/my-courses',
            { signal },
          ),
        ])

        const upcomingSessions = upcomingRes.data.data.map(mapApiSession)

        // 2. Fetch all sessions for every enrolled course in parallel
        const enrolledCourses = enrolledRes.data.data
        const courseSessionsResults = await Promise.allSettled(
          enrolledCourses.map((course) =>
            api.get<{ message: string; data: ApiSession[] }>(
              `/courses/${course.id ?? course.courseId}/sessions`,
              { signal },
            ),
          ),
        )

        // 3. Collect COMPLETED sessions, deduplicated by sessionId
        const seen = new Set<number>()
        const completedSessions: LearningSession[] = []

        for (const result of courseSessionsResults) {
          if (result.status === 'rejected') continue
          for (const s of result.value.data.data) {
            if (s.status === 'COMPLETED' && !seen.has(s.sessionId)) {
              seen.add(s.sessionId)
              completedSessions.push(mapApiSession(s))
            }
          }
        }

        // Sort completed descending (most recent first)
        completedSessions.sort(
          (a, b) => new Date(b.startsAt).getTime() - new Date(a.startsAt).getTime(),
        )

        setUpcoming(upcomingSessions)
        setCompleted(completedSessions)
        setPageState('ok')
      } catch (err: unknown) {
        if (axios.isCancel(err)) return
        setErrorMsg(
          axios.isAxiosError(err)
            ? (err.response?.data as { message?: string })?.message ??
                `Failed to load sessions (${err.response?.status ?? 'network error'})`
            : 'Failed to load sessions.',
        )
        setPageState('error')
      }
    }

    load()
    return () => controller.abort()
  }, [])

  const query = searchTerm.trim().toLowerCase()

  const upcomingSessions = useMemo(
    () => upcoming.filter((s) => matchesSearch(s, query)),
    [upcoming, query],
  )

  const completedSessions = useMemo(
    () => completed.filter((s) => matchesSearch(s, query)),
    [completed, query],
  )

  return (
    <div className="workspace-stack my-learning">
      <header className="workspace-intro my-learning__intro">
        <div className="my-learning__intro-copy">
          <h1>My sessions</h1>
          <p>View your upcoming sessions and completed training.</p>
        </div>

        <label className="my-learning__search">
          <Search size={17} aria-hidden="true" />
          <input
            type="search"
            placeholder="Search sessions or courses..."
            aria-label="Search sessions or courses"
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
          />
        </label>
      </header>

      {pageState === 'loading' && (
        <p className="my-learning__empty" style={{ paddingBlock: 'var(--space-8)' }}>
          Loading your sessions…
        </p>
      )}

      {pageState === 'error' && (
        <p className="my-learning__empty" style={{ color: 'var(--color-danger)' }}>
          {errorMsg}
        </p>
      )}

      {pageState === 'ok' && (
        <div className="my-learning__sections">
          <SessionSection
            title="Upcoming Sessions"
            sessions={upcomingSessions}
            emptyMessage={
              query
                ? 'No upcoming sessions match your search.'
                : 'You have no upcoming sessions.'
            }
          />

          <SessionSection
            title="Completed Sessions"
            sessions={completedSessions}
            emptyMessage={
              query
                ? 'No completed sessions match your search.'
                : 'You have no completed sessions yet.'
            }
          />
        </div>
      )}

      <div className="my-learning__actions">
        <ButtonLink to={`${paths.learner}/catalog`} variant="ghost">
          Browse catalog
        </ButtonLink>
      </div>
    </div>
  )
}

// ── Sub-components ────────────────────────────────────────────────────

function SessionSection({
  title,
  sessions,
  emptyMessage,
}: {
  title: string
  sessions: LearningSession[]
  emptyMessage: string
}) {
  return (
    <Card className="my-learning__section">
      <CardHeader
        title={title}
        action={
          <span className="my-learning__count">
            {sessions.length} {sessions.length === 1 ? 'session' : 'sessions'}
          </span>
        }
      />

      <CardBody className="my-learning__session-list">
        {sessions.length > 0 ? (
          sessions.map((session) => (
            <SessionCard key={session.id} session={session} />
          ))
        ) : (
          <p className="my-learning__empty">{emptyMessage}</p>
        )}
      </CardBody>
    </Card>
  )
}

function SessionCard({ session }: { session: LearningSession }) {
  const isVirtual = session.trainingMode === 'ONLINE'

  return (
    <article
      className="my-learning__session"
      data-course-id={session.courseId}
    >
      <div className="my-learning__session-content">
        <h3 className="my-learning__session-title">{session.title}</h3>
        <p className="my-learning__course-name">{session.courseTitle}</p>
        <time className="my-learning__schedule" dateTime={session.startsAt}>
          {formatSessionSchedule(session)}
        </time>
      </div>

      <Badge
        tone={isVirtual ? 'neutral' : 'success'}
        className="my-learning__mode"
      >
        {isVirtual ? 'Virtual' : 'In person'}
      </Badge>
    </article>
  )
}
