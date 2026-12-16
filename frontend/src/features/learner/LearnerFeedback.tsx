import { useCallback, useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import axios from 'axios'
import { Badge, Button, Card, CardBody, CardHeader } from '@/components/ui'
import { api } from '@/services/api'
import './learner.css'

type FeedbackSession = {
  sessionId: number
  title: string
  courseTitle: string | null
  trainingMode: string
  startAt: string
  endAt: string
  submitted: boolean
}

const RATINGS = [1, 2, 3, 4, 5]
const MAX_COMMENT = 2000

function message(error: unknown): string {
  if (axios.isAxiosError(error)) {
    if (!error.response) return 'Could not reach the LMS backend. Please try again.'
    const data = error.response.data as { message?: string; fieldErrors?: Record<string, string> } | undefined
    const field = data?.fieldErrors ? Object.entries(data.fieldErrors)[0] : undefined
    if (field) return `${field[0]}: ${field[1]}`
    return data?.message ?? `Request failed (HTTP ${error.response.status}).`
  }
  return error instanceof Error ? error.message : 'Something went wrong.'
}

const when = (iso: string) => {
  const d = new Date(iso)
  return Number.isNaN(d.getTime()) ? '' : new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(d)
}

/**
 * Learners rate the sessions they attended (1 to 5) and write a comment. It is anonymous to trainers:
 * the backend keeps the learner id for integrity, but no API ever sends it to a trainer.
 *   GET  /learner/feedback/sessions            completed sessions the learner attended
 *   POST /learner/feedback/sessions/{id}       { rating, comment }
 */
export function LearnerFeedbackPage() {
  const [items, setItems] = useState<FeedbackSession[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [openId, setOpenId] = useState<number | null>(null)
  const [rating, setRating] = useState<number | null>(null)
  const [comment, setComment] = useState('')
  const [saving, setSaving] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const { data } = await api.get<FeedbackSession[]>('/learner/feedback/sessions')
      setItems(Array.isArray(data) ? data : [])
    } catch (e) {
      setError(message(e))
    } finally {
      setLoading(false)
    }
  }, [])
  useEffect(() => { void load() }, [load])

  const openForm = (id: number) => { setOpenId(id); setRating(null); setComment(''); setError(''); setNotice('') }

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    if (openId === null) return
    if (rating === null) { setError('Choose a rating from 1 to 5.'); return }
    if (!comment.trim()) { setError('Please write a short comment about the session.'); return }
    setSaving(true); setError('')
    try {
      await api.post(`/learner/feedback/sessions/${openId}`, { rating, comment: comment.trim() })
      setNotice('Thank you. Your anonymous feedback was submitted.')
      setOpenId(null)
      await load()
    } catch (e) {
      setError(message(e))
    } finally {
      setSaving(false)
    }
  }

  const waiting = items.filter((i) => !i.submitted)
  const done = items.filter((i) => i.submitted)

  return <div className="workspace-stack">
    <header className="workspace-intro">
      <h1>Session feedback</h1>
      <p>Rate the sessions you attended. Your feedback is anonymous: your trainer sees your rating and comment, never your name.</p>
    </header>
    {error && <p className="feedback-message feedback-message--error" role="alert">{error}</p>}
    {notice && <p className="feedback-message" role="status">{notice}</p>}

    <Card>
      <CardHeader title="Waiting for your feedback" description="Completed sessions you attended." />
      <CardBody>
        {loading ? <p>Loading sessions…</p> : waiting.length === 0
          ? <p>Nothing to review right now. Sessions appear here after your trainer has completed them.</p>
          : waiting.map((s) => (
            <div className="feedback-session" key={s.sessionId}>
              <div className="feedback-session__head">
                <div><strong>{s.title}</strong><small>{s.courseTitle ?? 'Standalone event'} · {s.trainingMode === 'ONLINE' ? 'Online' : 'Offline'} · {when(s.startAt)}</small></div>
                {openId !== s.sessionId && <Button onClick={() => openForm(s.sessionId)}>Give feedback</Button>}
              </div>
              {openId === s.sessionId && <form className="feedback-form" onSubmit={submit}>
                <fieldset>
                  <legend>How would you rate this session? (1 = very poor, 5 = excellent)</legend>
                  <div className="feedback-rating" role="radiogroup" aria-label="Rating from 1 to 5">
                    {RATINGS.map((r) => (
                      <button type="button" key={r} role="radio" aria-checked={rating === r}
                        className={`feedback-rating__option${rating === r ? ' is-selected' : ''}`} onClick={() => setRating(r)}>{r}</button>
                    ))}
                  </div>
                </fieldset>
                <label>
                  <span>Your feedback *</span>
                  <textarea rows={4} maxLength={MAX_COMMENT} value={comment} onChange={(e) => setComment(e.target.value)} placeholder="What went well? What could be better?" required />
                  <small>{comment.length} / {MAX_COMMENT}</small>
                </label>
                <p className="feedback-anonymous">Anonymous: your trainer will never see your name with this feedback.</p>
                <div className="feedback-form__actions">
                  <Button type="button" variant="lite" onClick={() => setOpenId(null)}>Cancel</Button>
                  <Button type="submit" disabled={saving}>{saving ? 'Submitting…' : 'Submit feedback'}</Button>
                </div>
              </form>}
            </div>
          ))}
      </CardBody>
    </Card>

    {done.length > 0 && <Card>
      <CardHeader title="Already submitted" />
      <CardBody>
        {done.map((s) => (
          <div className="feedback-session feedback-session--done" key={s.sessionId}>
            <div><strong>{s.title}</strong><small>{s.courseTitle ?? 'Standalone event'} · {when(s.startAt)}</small></div>
            <Badge tone="success">Feedback submitted</Badge>
          </div>
        ))}
      </CardBody>
    </Card>}
  </div>
}
