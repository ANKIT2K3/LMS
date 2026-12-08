import { Link } from 'react-router-dom'

import { paths } from '@/app/paths'

import { learningTracks } from './learningTrackData'
import type { LearningTrack } from './learningTrackData'
import './learningtracks.css'

export function LearningTracksPage() {
  return (
    <div className="workspace-stack learning-tracks">
      <header className="workspace-intro learning-tracks__intro">
        <h1>Learning tracks</h1>
        <p>Curated paths that group sessions into a skill you can build end to end.</p>
      </header>

      <section className="learning-tracks__list" aria-label="Your learning tracks">
        {learningTracks.map((track) => (
          <LearningTrackCard key={track.id} track={track} />
        ))}
      </section>
    </div>
  )
}

export function LearningTrackCard({ track }: { track: LearningTrack }) {
  const completedSessions = track.sessions.filter(({ status }) => status === 'completed').length
  const progress = Math.round((completedSessions / track.sessions.length) * 100)

  return (
    <Link
      className="learning-track-link"
      to={`${paths.learner}/tracks/${track.id}`}
      aria-label={`View ${track.title} learning track`}
    >
      <article className="learning-track" data-color={track.color}>
        <h2 className="learning-track__title">{track.title}</h2>
        <p className="learning-track__description">{track.description}</p>
        <div className="learning-track__progress-row">
          <div
            className="learning-track__progress"
            role="progressbar"
            aria-label={`${track.title}: ${completedSessions} of ${track.sessions.length} sessions completed`}
            aria-valuemin={0}
            aria-valuemax={track.sessions.length}
            aria-valuenow={completedSessions}
          >
            <span style={{ width: `${progress}%` }} />
          </div>
          <span className="learning-track__progress-label">
            {completedSessions}/{track.sessions.length} · {progress}%
          </span>
        </div>
      </article>
    </Link>
  )
}
