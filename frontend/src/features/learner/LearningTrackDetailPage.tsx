import { ArrowLeft, Check } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'

import { paths } from '@/app/paths'

import { learningTracks } from './learningTrackData'
import type { LearningTrackSessionStatus } from './learningTrackData'
import './learningtracks.css'

const sessionStatusLabel: Record<LearningTrackSessionStatus, string> = {
  completed: 'Completed · QR-verified',
  registered: 'You are registered',
  available: 'Open for registration',
  scheduled: 'Scheduled soon',
}

const actionLabel: Record<LearningTrackSessionStatus, string> = {
  completed: 'Done',
  registered: 'Registered',
  available: 'Available',
  scheduled: 'Coming soon',
}

export function LearningTrackDetailPage() {
  const { trackId } = useParams<{ trackId: string }>()
  const track = learningTracks.find((item) => item.id === trackId)

  if (!track) {
    return (
      <div className="learning-track-detail">
        <Link className="learning-track-detail__back" to={`${paths.learner}/tracks`}>
          <ArrowLeft size={14} aria-hidden="true" />
          Back to tracks
        </Link>
        <p className="learning-track-detail__not-found">Learning track not found.</p>
      </div>
    )
  }

  const sessions = track.sessions
  const completedSessions = sessions.filter(({ status }) => status === 'completed').length
  const progress = Math.round((completedSessions / sessions.length) * 100)

  return (
    <div className="learning-track-detail">
      <Link className="learning-track-detail__back" to={`${paths.learner}/tracks`}>
        <ArrowLeft size={14} aria-hidden="true" />
        Back to tracks
      </Link>

      <section className="learning-track-detail__hero" data-color={track.color}>
        <span className="learning-track-detail__eyebrow">
          Learning track · {completedSessions} of {sessions.length} complete
        </span>
        <h1>{track.title}</h1>
        <p>{track.description}</p>
        <div className="learning-track-detail__progress-row">
          <div
            className="learning-track-detail__progress"
            role="progressbar"
            aria-label={`${track.title}: ${completedSessions} of ${sessions.length} sessions completed`}
            aria-valuemin={0}
            aria-valuemax={sessions.length}
            aria-valuenow={completedSessions}
          >
            <span style={{ width: `${progress}%` }} />
          </div>
          <strong>{progress}%</strong>
        </div>
      </section>

      <section className="learning-track-detail__path" aria-label={`${track.title} path`}>
        <header className="learning-track-detail__path-header">
          <h2>Path</h2>
          <span>{sessions.length} sessions</span>
        </header>
        <ol className="learning-track-detail__sessions">
          {sessions.map((session, index) => (
            <li
              className="learning-track-detail__session"
              data-status={session.status}
              key={session.id}
            >
              <span className="learning-track-detail__step" aria-hidden="true">
                {session.status === 'completed' ? <Check size={14} /> : index + 1}
              </span>
              <div className="learning-track-detail__session-copy">
                <h3>{session.title}</h3>
                <p>{sessionStatusLabel[session.status]}</p>
              </div>
              <button
                className="learning-track-detail__action"
                type="button"
                disabled
                aria-label={`${actionLabel[session.status]}: ${session.title}`}
              >
                {actionLabel[session.status]}
                {session.status === 'completed' && <Check size={12} aria-hidden="true" />}
              </button>
            </li>
          ))}
        </ol>
      </section>

      <p className="learning-track-detail__certificate">
        Finish all {sessions.length} sessions to earn the track certificate.
      </p>
    </div>
  )
}
