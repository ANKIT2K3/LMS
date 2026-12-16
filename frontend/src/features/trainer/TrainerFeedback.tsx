import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Star } from 'lucide-react'
import { Badge, Card, CardBody, CardHeader } from '@/components/ui'
import { api } from '@/services/api'
import { apiMessage, formatDate, formatDateTime } from './trainer-utils'
import './trainer-extras.css'

type OverviewRow = {
  sessionId: number
  title: string
  courseTitle: string | null
  startAt: string
  responses: number
  averageRating: number
}
type Overview = { totalResponses: number; averageRating: number | null; sessions: OverviewRow[] }
type FeedbackItem = { rating: number; comment: string; updatedAt: string }
type Detail = {
  sessionId: number
  title: string
  responses: number
  averageRating: number | null
  distribution: number[]
  comments: FeedbackItem[]
}

const stars = (value: number | null) => (value === null ? '—' : value.toFixed(1))

/**
 * Feedback received on the trainer's sessions. Feedback is anonymous: the backend never stores or
 * returns who wrote it, only the rating (1 to 5), the comment and when it was last updated.
 *   GET /trainer/feedback                       overview of every session that has feedback
 *   GET /trainer/sessions/{id}/feedback         ratings breakdown and comments for one session
 */
export function TrainerFeedbackPage() {
  const [params, setParams] = useSearchParams()
  const selected = params.get('session')
  const [overview, setOverview] = useState<Overview | null>(null)
  const [detail, setDetail] = useState<Detail | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadingDetail, setLoadingDetail] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    api.get<Overview>('/trainer/feedback')
      .then(({ data }) => setOverview(data))
      .catch((e) => setError(apiMessage(e)))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    if (!selected) { setDetail(null); return }
    setLoadingDetail(true); setError('')
    api.get<Detail>(`/trainer/sessions/${selected}/feedback`)
      .then(({ data }) => setDetail(data))
      .catch((e) => { setDetail(null); setError(apiMessage(e)) })
      .finally(() => setLoadingDetail(false))
  }, [selected])

  const open = (id: number) => setParams({ session: String(id) })
  const maxCount = detail ? Math.max(1, ...detail.distribution) : 1

  return <div className="workspace-stack trainer-page">
    <header className="workspace-intro">
      <h1>Session feedback</h1>
      <p>See how learners rated your sessions. Feedback is anonymous: you see ratings and comments, never names.</p>
    </header>
    {error && <p className="trainer-workflow-message trainer-workflow-message--error" role="alert">{error}</p>}

    <div className="trainer-feedback-tiles">
      <Card><CardBody><span>Responses</span><strong>{loading ? '…' : overview?.totalResponses ?? 0}</strong></CardBody></Card>
      <Card><CardBody><span>Average rating (1 to 5)</span><strong>{loading ? '…' : stars(overview?.averageRating ?? null)}</strong></CardBody></Card>
      <Card><CardBody><span>Sessions rated</span><strong>{loading ? '…' : overview?.sessions.length ?? 0}</strong></CardBody></Card>
    </div>

    <Card>
      <CardHeader title="Sessions with feedback" description="Choose a session to read its comments." />
      <CardBody>
        {loading ? <p>Loading feedback…</p> : !overview || overview.sessions.length === 0
          ? <p>No feedback yet. Learners can rate a session after it has been completed.</p>
          : overview.sessions.map((row) => (
            <button type="button" key={row.sessionId} className={`trainer-feedback-row${String(row.sessionId) === selected ? ' is-selected' : ''}`} onClick={() => open(row.sessionId)}>
              <span><strong>{row.title}</strong><small>{row.courseTitle ?? 'Standalone event'} · {formatDateTime(row.startAt)}</small></span>
              <Badge>{row.responses} {row.responses === 1 ? 'response' : 'responses'}</Badge>
              <span className="trainer-feedback-score"><Star size={14} aria-hidden="true" /> {stars(row.averageRating)}</span>
            </button>
          ))}
      </CardBody>
    </Card>

    {selected && <Card>
      <CardHeader title={detail?.title ?? 'Session feedback'} description={detail ? `${detail.responses} response${detail.responses === 1 ? '' : 's'} · average ${stars(detail.averageRating)} out of 5` : undefined} />
      <CardBody>
        {loadingDetail ? <p>Loading…</p> : !detail ? <p>Feedback could not be loaded.</p> : detail.responses === 0
          ? <p>No feedback has been submitted for this session yet.</p>
          : <>
            <div className="trainer-feedback-bars" aria-label="Ratings breakdown">
              {[5, 4, 3, 2, 1].map((score) => {
                const count = detail.distribution[score - 1] ?? 0
                return <div className="trainer-feedback-bar" key={score}>
                  <span>{score}</span>
                  <div><i style={{ width: `${(count / maxCount) * 100}%` }} /></div>
                  <span>{count}</span>
                </div>
              })}
            </div>
            <h3>Comments</h3>
            {detail.comments.map((item, index) => (
              <article className="trainer-feedback-comment" key={index}>
                <div><Badge tone={item.rating >= 4 ? 'success' : item.rating <= 1 ? 'danger' : 'neutral'}>{item.rating} / 5</Badge><small>{formatDate(item.updatedAt)}</small></div>
                <p>{item.comment}</p>
              </article>
            ))}
          </>}
      </CardBody>
    </Card>}
  </div>
}
