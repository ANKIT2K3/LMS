import { useMemo, useState } from 'react'
import { Search } from 'lucide-react'

import { paths } from '@/app/paths'
import type { TrainingMode } from '@/services/courseService'
import { Badge, ButtonLink, Card, CardBody, CardHeader } from '@/components/ui'

import './my-learning.css'

interface SessionLocation {
  name: string
  city?: string
}

/**
 * The page's session view-model.
 *
 * `courseId` is intentionally included so that a session can later navigate
 * to the corresponding course detail page.
 */
export interface LearningSession {
  id: string
  courseId: number
  title: string
  courseTitle: string
  startsAt: string
  trainingMode: TrainingMode
  location: SessionLocation | null
}

export interface MyLearningData {
  upcoming: LearningSession[]
  completed: LearningSession[]
}

/**
 * Temporary UI data.
 *
 * Replace this object with data returned by the learner service when the
 * backend integration is ready. Keep the MyLearningData structure, or map
 * the backend response into it inside the service.
 *
 * The courseId values below are placeholders. Replace them with actual
 * course IDs from the course API before enabling course-detail navigation.
 */
const SAMPLE_MY_LEARNING_DATA: MyLearningData = {
  upcoming: [
    {
      id: 'upcoming-session-1',
      courseId: 101,
      title: 'Design Thinking Workshop - Day 2',
      courseTitle: 'Design Thinking Workshop',
      startsAt: '2026-12-05T11:00:00+05:30',
      trainingMode: 'OFFLINE',
      location: {
        name: 'Room B4',
        city: 'Kolkata',
      },
    },
    {
      id: 'upcoming-session-2',
      courseId: 102,
      title: 'Spring Boot: Live Lab',
      courseTitle: 'Spring Boot',
      startsAt: '2026-12-12T14:00:00+05:30',
      trainingMode: 'ONLINE',
      location: null,
    },
  ],

  completed: [
    {
      id: 'completed-session-1',
      courseId: 101,
      title: 'Design Thinking Workshop - Day 1',
      courseTitle: 'Design Thinking Workshop',
      startsAt: '2026-12-02T10:00:00+05:30',
      trainingMode: 'OFFLINE',
      location: {
        name: 'Room B4',
        city: 'Kolkata',
      },
    },
    {
      id: 'completed-session-2',
      courseId: 102,
      title: 'Spring Boot: Basics',
      courseTitle: 'Spring Boot',
      startsAt: '2026-11-28T10:30:00+05:30',
      trainingMode: 'ONLINE',
      location: null,
    },
  ],
}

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

export function MyLearningPage() {
  const [searchTerm, setSearchTerm] = useState('')

  // Replace this sample-data source with the learner service response
  // when the backend contract is available.
  const learningData = SAMPLE_MY_LEARNING_DATA

  const query = searchTerm.trim().toLowerCase()

  const upcomingSessions = useMemo(
    () => learningData.upcoming.filter((session) => matchesSearch(session, query)),
    [learningData.upcoming, query],
  )

  const completedSessions = useMemo(
    () => learningData.completed.filter((session) => matchesSearch(session, query)),
    [learningData.completed, query],
  )

  return (
    <div className="workspace-stack my-learning">
      <header className="workspace-intro my-learning__intro">
        <div className="my-learning__intro-copy">
          <h1>My learning</h1>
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

      <div className="my-learning__sections">
        <SessionSection
          title="Upcoming Sessions"
          sessions={upcomingSessions}
          emptyMessage="No upcoming sessions match your search."
        />

        <SessionSection
          title="Completed Sessions"
          sessions={completedSessions}
          emptyMessage="No completed sessions match your search."
        />
      </div>

      <div className="my-learning__actions">
        <ButtonLink to={`${paths.learner}/catalog`} variant="ghost">
          Browse catalog
        </ButtonLink>
      </div>
    </div>
  )
}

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
        <h3 className="my-learning__session-title">
          {session.title}
        </h3>

        <p className="my-learning__course-name">
          {session.courseTitle}
        </p>

        <time
          className="my-learning__schedule"
          dateTime={session.startsAt}
        >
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