import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { BookOpen, CalendarDays, CheckCircle2, ChevronRight, Plus, Search, Users, X } from 'lucide-react'

import { paths } from '@/app/paths'
import { Badge, Button, ButtonLink, Card, CardBody, CardHeader, Input, Spinner } from '@/components/ui'
import { useAuth } from '@/features/auth/AuthContext'
import { api } from '@/services/api'
import type { Cohort } from './CohortForm'
import { SessionLocationSelect } from './SessionLocationSelect'
import { COHORTS, apiMessage, formatDateTime, label } from './trainer-utils'
import type { Session } from './trainer-utils'
import './trainer-dashboard.css'
import './trainer-create-session.css'
import './trainer-catalog.css'

type DashboardData = {
  courses: { total: number }
  learners: { distinctLearners: number; totalAssignments: number; notStarted: number; inProgress: number; completed: number; completionRate: number }
  upcomingSessions: Session[]
}

const sessionsPath = paths.trainer + '/sessions'
const cohortsPath = paths.trainer + '/cohorts'

function sessionStatusTone(status: string) {
  if (status === 'COMPLETED') return 'complete'
  if (status === 'ONGOING') return 'success'
  if (status === 'CANCELLED') return 'danger'
  return 'neutral'
}

function SessionRow({ session }: { session: Session }) {
  const date = new Date(session.startAt)
  const validDate = !Number.isNaN(date.getTime())
  return (
    <Link to={sessionsPath + '/' + session.id} className="trainer-schedule-row">
      <span className="trainer-dashboard__date" aria-hidden="true">
        <strong>{validDate ? date.getDate() : '—'}</strong>
        <span>{validDate && new Intl.DateTimeFormat(undefined, { month: 'short' }).format(date)}</span>
      </span>
      <span className="trainer-dashboard__session-copy">
        <strong>{session.title}</strong>
        <small>{session.courseTitle ?? 'Standalone event'} · {formatDateTime(session.startAt)}</small>
        {session.trainingMode === 'OFFLINE' && session.venue && <small>{session.venue}</small>}
      </span>
      <span className="trainer-schedule-row__tags">
        <Badge>{session.trainingMode === 'OFFLINE' ? 'Classroom' : 'Online'}</Badge>
        <Badge tone={sessionStatusTone(session.status)}>{label(session.status)}</Badge>
      </span>
      <ChevronRight className="trainer-schedule-row__arrow" aria-hidden="true" size={17} />
    </Link>
  )
}

export function TrainerDashboard() {
  const { user } = useAuth()
  const [data, setData] = useState<DashboardData | null>(null)
  const [sessions, setSessions] = useState<Session[] | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [retry, setRetry] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    const options = { signal: controller.signal }
    void Promise.allSettled([
      api.get<DashboardData>('/trainer/dashboard', options),
      api.get<Session[]>('/trainer/sessions', { ...options, params: { scope: 'ALL' } }),
    ]).then(([dashboard, schedule]) => {
      if (controller.signal.aborted) return
      if (dashboard.status === 'fulfilled') setData(dashboard.value.data)
      if (schedule.status === 'fulfilled') setSessions(schedule.value.data)
      if (dashboard.status === 'rejected' || schedule.status === 'rejected') {
        setError('Some dashboard information could not be loaded.')
      }
      setLoading(false)
    })
    return () => controller.abort()
  }, [retry])

  const [next, ...following] = data?.upcomingSessions ?? []
  const completed = sessions?.filter((session) => session.status === 'COMPLETED').length
  const stats = [
    { title: 'My cohorts', count: data?.courses.total, to: cohortsPath, Icon: BookOpen },
    { title: 'All sessions', count: sessions?.length, to: sessionsPath + '?view=all', Icon: CalendarDays },
    { title: 'Completed sessions', count: completed, to: sessionsPath + '?view=all&status=COMPLETED', Icon: CheckCircle2 },
    { title: 'Learners', count: data?.learners.distinctLearners, to: paths.trainer + '/progress', Icon: Users },
  ]

  return (
    <div className="workspace-stack trainer-page">
      <header className="workspace-intro trainer-sessions-page__header">
        <div>
          <h1>Training dashboard</h1>
          <p>Welcome back, {user?.name?.trim().split(/\s+/)[0] || 'Trainer'}.</p>
        </div>
        <ButtonLink to={sessionsPath + '?create=1'}><Plus size={16} /> Create session</ButtonLink>
      </header>

      {error && (
        <div className="trainer-dashboard__error" role="alert">
          <span>{error}</span>
          <Button variant="lite" size="small" onClick={() => {
            setLoading(true)
            setError('')
            setRetry((value) => value + 1)
          }}>Retry</Button>
        </div>
      )}

      <section className="trainer-dashboard__stats" aria-label="Training overview" aria-busy={loading}>
        {stats.map(({ title, count, to, Icon }) => (
          <Link key={title} to={to} className="trainer-dashboard__stat trainer-overview-link">
            <span className="trainer-dashboard__stat-icon"><Icon size={18} aria-hidden="true" /></span>
            <p>{title}</p>
            <strong>{count ?? (loading || error ? '—' : 0)}</strong>
          </Link>
        ))}
      </section>

      {next && (
        <section className="trainer-dashboard__hero" aria-labelledby="trainer-next-session">
          <div className="trainer-dashboard__hero-copy">
            <span className="trainer-dashboard__hero-label">Next session</span>
            <h2 id="trainer-next-session">{next.title}</h2>
            <p>{next.courseTitle ?? 'Standalone event'} · {formatDateTime(next.startAt)}</p>
          </div>
          <ButtonLink to={sessionsPath + '/' + next.id}>Open session</ButtonLink>
        </section>
      )}

      <div className="trainer-dashboard__columns">
        <Card>
          <CardHeader title={next ? 'Later on the schedule' : 'Upcoming sessions'} action={
            <ButtonLink variant="lite" size="small" to={sessionsPath}>View schedule</ButtonLink>
          } />
          <CardBody>
            {loading && !data ? <Spinner label="Loading schedule" /> : following.length > 0 ? (
              <div className="trainer-sessions-list">{following.map((session) => <SessionRow key={session.id} session={session} />)}</div>
            ) : (
              <p className="trainer-list-empty">
                {next ? 'No other upcoming sessions.' : error ? 'The schedule is unavailable.' : 'No sessions are scheduled yet.'}
              </p>
            )}
          </CardBody>
        </Card>
        <Card>
          <CardHeader title="Learner progress" action={
            <ButtonLink variant="lite" size="small" to={paths.trainer + '/progress'}>View progress</ButtonLink>
          } />
          <CardBody>
            {data ? (
              <div className="trainer-progress-summary">
                <strong>{data.learners.completionRate}% completed</strong>
                <progress aria-label="Assignment completion" value={data.learners.completionRate} max={100} />
                <div className="trainer-dashboard__session-tags">
                  <Badge>{data.learners.notStarted} not started</Badge>
                  <Badge tone="warning">{data.learners.inProgress} in progress</Badge>
                  <Badge tone="success">{data.learners.completed} completed</Badge>
                </div>
              </div>
            ) : loading ? <Spinner label="Loading progress" /> : <p className="trainer-list-empty">Progress is unavailable.</p>}
          </CardBody>
        </Card>
      </div>
    </div>
  )
}

function CreateSessionForm({ requestedCohort, onCreated, onCancel }: { requestedCohort: string; onCreated: (session: Session) => void; onCancel: () => void }) {
  const [courses, setCourses] = useState<Cohort[]>([])
  const [courseId, setCourseId] = useState(requestedCohort)
  const [title, setTitle] = useState('')
  const [mode, setMode] = useState<'ONLINE' | 'OFFLINE'>('ONLINE')
  const [venue, setVenue] = useState('')
  const [locationId, setLocationId] = useState('')
  const [meetingLink, setMeetingLink] = useState('')
  const [description, setDescription] = useState('')
  const [startAt, setStartAt] = useState('')
  const [endAt, setEndAt] = useState('')
  const [capacity, setCapacity] = useState('30')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [loadingCohorts, setLoadingCohorts] = useState(true)
  const [cohortError, setCohortError] = useState('')
  useEffect(() => {
    const controller = new AbortController()
    void api.get<Cohort[]>(COHORTS, { signal: controller.signal }).then(({ data }) => {
      if (controller.signal.aborted) return
      const available = data.filter((cohort) => cohort.status !== 'ARCHIVED')
      setCourses(available)
      if (requestedCohort && !available.some((cohort) => String(cohort.id) === requestedCohort)) {
        setCohortError('This cohort is unavailable for scheduling. Select another cohort or choose Standalone event.')
      }
    }).catch((e) => {
      if (!controller.signal.aborted) setCohortError(apiMessage(e, 'Could not load cohorts.'))
    }).finally(() => {
      if (!controller.signal.aborted) setLoadingCohorts(false)
    })
    return () => controller.abort()
  }, [requestedCohort])
  // A session inside a cohort always uses the cohort's mode. Only a standalone event chooses its own.
  const selectedCourse = courses.find(c => String(c.id) === courseId)
  const effectiveMode: 'ONLINE' | 'OFFLINE' = selectedCourse ? (selectedCourse.trainingMode === 'OFFLINE' ? 'OFFLINE' : 'ONLINE') : mode
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError('')
    if (!title.trim() || !startAt || !endAt) { setError('Please complete all required fields.'); return }
    if (effectiveMode === 'ONLINE' && !/^https?:\/\/\S+$/i.test(meetingLink.trim())) { setError('Enter a valid online meeting link starting with http:// or https://.'); return }
    if (effectiveMode === 'OFFLINE' && !locationId && !venue.trim() && !selectedCourse?.location) { setError('Select a location or enter a venue for this offline session.'); return }
    const start = new Date(startAt); const end = new Date(endAt)
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end <= start) { setError('End time must be after start time.'); return }
    const seats = !selectedCourse && capacity.trim() ? Number(capacity) : null
    if (seats !== null && (!Number.isInteger(seats) || seats < 1)) { setError('Capacity must be a positive whole number.'); return }
    try {
      setLoading(true)
      const { data } = await api.post<Session>(courseId ? `/trainer/courses/${courseId}/sessions` : '/trainer/events', {
        title: title.trim(), description: description.trim() || null,
        ...(selectedCourse ? {} : { trainingMode: mode }),
        locationId: effectiveMode === 'OFFLINE' && locationId ? Number(locationId) : null,
        venue: effectiveMode === 'OFFLINE' ? venue.trim() || null : null,
        meetingLink: effectiveMode === 'ONLINE' ? meetingLink.trim() : null,
        startAt: start.toISOString(), endAt: end.toISOString(), capacity: seats,
      })
      onCreated(data)
    } catch (e) { setError(apiMessage(e)) }
    finally { setLoading(false) }
  }
  return (
    <Card>
      <CardHeader title="Create session" action={<Button variant="ghost" onClick={onCancel}><X size={16} /> Close</Button>} />
      <CardBody>
        <form className="trainer-create-session" onSubmit={submit}>
          <label>
            <span>Cohort</span>
            <select value={courseId} disabled={loadingCohorts} onChange={(event) => { setCourseId(event.target.value); setLocationId('') }}>
              {courseId && !selectedCourse && (
                <option value={courseId} disabled>{loadingCohorts ? 'Loading selected cohort…' : 'Cohort unavailable'}</option>
              )}
              <option value="">{loadingCohorts ? 'Loading cohorts…' : 'Standalone event'}</option>
              {courses.map((cohort) => <option key={cohort.id} value={cohort.id}>{cohort.title}</option>)}
            </select>
          </label>

          <label>
            <span>Session title *</span>
            <input value={title} onChange={(event) => setTitle(event.target.value)} maxLength={200} required />
          </label>
          <label>
            <span>Description</span>
            <textarea value={description} onChange={(event) => setDescription(event.target.value)} maxLength={5000} rows={3} />
          </label>

          <label>
            <span>Session mode</span>
            {selectedCourse ? (
              <input value={effectiveMode === 'ONLINE' ? 'Online (set by the cohort)' : 'Classroom (set by the cohort)'} readOnly />
            ) : (
              <select value={mode} onChange={(event) => setMode(event.target.value as 'ONLINE' | 'OFFLINE')}>
                <option value="ONLINE">Online</option>
                <option value="OFFLINE">Classroom</option>
              </select>
            )}
          </label>

          {effectiveMode === 'ONLINE' ? (
            <label>
              <span>Meeting link *</span>
              <input type="url" value={meetingLink} onChange={(event) => setMeetingLink(event.target.value)}
                required placeholder="https://meet.google.com/..." />
            </label>
          ) : (
            <>
              <SessionLocationSelect value={locationId} onChange={setLocationId}
                defaultLabel={selectedCourse?.location ? 'Use cohort location — ' + selectedCourse.location.name : 'Enter a custom venue'} />
              <Input label="Venue" value={venue} onChange={(event) => setVenue(event.target.value)} maxLength={150}
                required={!locationId && !selectedCourse?.location} placeholder={locationId ? 'Room or additional venue details' : selectedCourse?.location?.name ?? 'Building or room'}
                hint={locationId ? 'Leave blank to use the selected location.' :
                  selectedCourse?.location ? 'Defaults to ' + selectedCourse.location.name + '.' : undefined} />
            </>
          )}

          <div className="trainer-create-session__grid">
            <label>
              <span>Start date and time *</span>
              <input type="datetime-local" value={startAt} onChange={(event) => setStartAt(event.target.value)} required />
            </label>
            <label>
              <span>End date and time *</span>
              <input type="datetime-local" value={endAt} onChange={(event) => setEndAt(event.target.value)} required />
            </label>
          </div>

          {selectedCourse ? <p>Cohort capacity · {selectedCourse.capacity ?? 'Unlimited seats'}</p> : (
            <label>
              <span>Event capacity</span>
              <input type="number" min="1" step="1" value={capacity} onChange={(event) => setCapacity(event.target.value)} />
            </label>
          )}
          {cohortError && <p role="status">{cohortError}</p>}
          {error && <p className="trainer-create-session__error" role="alert">{error}</p>}
          <div className="trainer-create-session__actions">
            <Button variant="lite" onClick={onCancel}>Cancel</Button>
            <Button type="submit" disabled={loading || loadingCohorts || Boolean(courseId && !selectedCourse)}>
              {loading ? 'Creating…' : 'Create session'}
            </Button>
          </div>
        </form>
      </CardBody>
    </Card>
  )
}

const sessionStatuses = [
  { value: 'SCHEDULED', label: 'Scheduled' },
  { value: 'ONGOING', label: 'In progress' },
  { value: 'COMPLETED', label: 'Completed' },
  { value: 'CANCELLED', label: 'Cancelled' },
]

function SessionList({ scope }: { scope: 'UPCOMING' | 'PAST' | 'ALL' }) {
  const [params, setParams] = useSearchParams()
  const [sessions, setSessions] = useState<Session[] | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [retry, setRetry] = useState(0)
  const [search, setSearch] = useState('')
  const [mode, setMode] = useState('')
  const requestedStatus = params.get('status')
  const status = sessionStatuses.find((item) => item.value === requestedStatus)?.value ?? ''

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    setError('')
    void api.get<Session[]>('/trainer/sessions', { params: { scope }, signal: controller.signal })
      .then(({ data }) => { if (!controller.signal.aborted) setSessions(data) })
      .catch((e) => { if (!controller.signal.aborted) setError(apiMessage(e)) })
      .finally(() => { if (!controller.signal.aborted) setLoading(false) })
    return () => controller.abort()
  }, [scope, retry])

  const term = search.trim().toLowerCase()
  const filtered = (sessions ?? []).filter((session) =>
    (!mode || session.trainingMode === mode) &&
    (!status || session.status === status) &&
    [session.title, session.courseTitle, session.venue].some((value) => value?.toLowerCase().includes(term)),
  )
  const hasFilters = Boolean(term || mode || status)
  function updateStatus(value: string) {
    const updated = new URLSearchParams(params)
    if (value) updated.set('status', value)
    else updated.delete('status')
    setParams(updated, { replace: true })
  }

  return (
    <Card>
      <CardBody>
        <div className="trainer-catalog-filters">
          <Input type="search" label="Search sessions" leading={<Search size={16} />} value={search}
            onChange={(event) => setSearch(event.target.value)} placeholder="Session, cohort or venue" />
          <div className="trainer-catalog-select">
            <label htmlFor="session-filter-mode">Training mode</label>
            <select id="session-filter-mode" value={mode} onChange={(event) => setMode(event.target.value)}>
              <option value="">All modes</option>
              <option value="ONLINE">Online</option>
              <option value="OFFLINE">Classroom</option>
            </select>
          </div>
          <div className="trainer-catalog-select">
            <label htmlFor="session-filter-status">Status</label>
            <select id="session-filter-status" value={status} onChange={(event) => updateStatus(event.target.value)}>
              <option value="">All statuses</option>
              {sessionStatuses.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
            </select>
          </div>
        </div>
        {loading ? <Spinner label="Loading sessions" /> : error ? (
          <div className="trainer-dashboard__error" role="alert">
            <span>{error}</span>
            <Button variant="lite" size="small" onClick={() => setRetry((value) => value + 1)}>Retry</Button>
          </div>
        ) : filtered.length ? (
          <>
            <p className="trainer-catalog-count" role="status">{filtered.length} {filtered.length === 1 ? 'session' : 'sessions'}</p>
            <div className="trainer-sessions-list">{filtered.map((session) => <SessionRow key={session.id} session={session} />)}</div>
          </>
        ) : (
          <div className="trainer-catalog-empty">
            <p role="status">{hasFilters ? 'No sessions match your filters.' : 'There are no sessions in this view.'}</p>
            {hasFilters && <Button variant="lite" size="small" onClick={() => {
              setSearch('')
              setMode('')
              updateStatus('')
            }}>Clear filters</Button>}
          </div>
        )}
      </CardBody>
    </Card>
  )
}

export function TrainerSessionsPage({ past = false }: { past?: boolean }) {
  const [params, setParams] = useSearchParams()
  const navigate = useNavigate()
  const scope = past ? 'PAST' : params.get('view') === 'all' ? 'ALL' : 'UPCOMING'
  const showCreate = params.get('create') === '1'
  const requestedCohort = params.get('cohort') ?? ''
  const views = [
    { name: 'Upcoming', scope: 'UPCOMING', to: sessionsPath },
    { name: 'Past', scope: 'PAST', to: sessionsPath + '/past' },
    { name: 'All sessions', scope: 'ALL', to: sessionsPath + '?view=all' },
  ]

  function setCreate(open: boolean) {
    const updated = new URLSearchParams(params)
    if (open) updated.set('create', '1')
    else {
      updated.delete('create')
      updated.delete('cohort')
    }
    setParams(updated, { replace: true })
  }

  return (
    <div className="workspace-stack trainer-page">
      <header className="workspace-intro trainer-sessions-page__header">
        <div><h1>My sessions</h1><p>Manage cohort sessions and standalone events.</p></div>
        <Button aria-expanded={showCreate} onClick={() => setCreate(!showCreate)}><Plus size={16} /> Create session</Button>
      </header>
      {showCreate && <CreateSessionForm key={requestedCohort} requestedCohort={requestedCohort}
        onCreated={(session) => void navigate(sessionsPath + '/' + session.id, { replace: true })}
        onCancel={() => setCreate(false)} />}
      <nav aria-label="Session views" className="trainer-catalog-tabs">
        {views.map((view) => <Link key={view.scope} to={view.to} aria-current={scope === view.scope ? 'page' : undefined}>
          {view.name}
        </Link>)}
      </nav>
      <SessionList key={scope} scope={scope} />
    </div>
  )
}

export function TrainerHistoryPage() {
  return <TrainerSessionsPage past />
}

export function TrainerProfilePage() {
  const { user } = useAuth()
  const [profile, setProfile] = useState<{ userId: number; fullName: string; email: string; role: string } | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    const controller = new AbortController()
    void api.get<NonNullable<typeof profile>>('/trainer/profile', { signal: controller.signal })
      .then(({ data }) => setProfile(data))
      .catch(e => {
        if (!controller.signal.aborted) setError(apiMessage(e))
      })
    return () => controller.abort()
  }, [])

  const name = profile?.fullName ?? user?.name ?? 'Trainer'
  return (
    <div className="workspace-stack trainer-page">
      <header className="workspace-intro"><h1>My profile</h1></header>
      <section className="trainer-profile-card">
        <div className="trainer-profile-head">
          <span className="trainer-profile-avatar" aria-hidden="true">{name.trim().charAt(0).toUpperCase() || 'T'}</span>
          <div><h2>{name}</h2><p>Trainer account</p></div>
        </div>
        <div className="trainer-profile-details">
          <div><span>Email address</span><strong>{profile?.email ?? user?.email ?? user?.id ?? '—'}</strong></div>
          <div><span>Account ID</span><strong>{profile?.userId ?? '—'}</strong></div>
          <div><span>Role</span><strong>{profile?.role ?? 'TRAINER'}</strong></div>
        </div>
        {error && <p className="trainer-profile-note" role="alert">{error}</p>}
      </section>
    </div>
  )
}
