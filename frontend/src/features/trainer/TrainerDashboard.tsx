import { useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertCircle, BookOpen, CalendarDays, CheckCircle2, Clock3, MapPin,
  ArrowLeft, Plus, Search, Video, Users, History, X,
} from 'lucide-react'

import { paths } from '@/app/paths'
import { Badge, Button, ButtonLink, Card, CardBody, CardHeader } from '@/components/ui'
import { api } from '@/services/api'
import './trainer-dashboard.css'
import './trainer-create-session.css'
import { useAuth } from '@/features/auth/AuthContext'
import { COHORTS, apiMessage } from './trainer-utils'

type Session = {
  id: number
  type?: string
  courseId: number | null
  courseTitle: string | null
  title: string
  venue: string | null
  meetingLink?: string | null
  startAt: string
  endAt: string
  capacity: number | null
  trainingMode: 'ONLINE' | 'OFFLINE' | string
  status: string
}
type Course = {
  id: number
  title: string
  description?: string | null
  trainingMode: 'ONLINE' | 'OFFLINE' | string
  status: string
  progressStatus: string
  startDate?: string | null
  endDate?: string | null
  durationHours?: number | null
}
type DashboardData = {
  courses: { total: number; draft: number; published: number; archived: number }
  events: { total: number; scheduled: number; ongoing: number; completed: number; cancelled: number }
  learners: { distinctLearners: number; totalAssignments: number; notStarted: number; inProgress: number; completed: number; completionRate: number }
  upcomingSessions: Session[]
}
const dateTime = (value: string) => {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? 'Date not available' : new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(date)
}
const shortDate = (value: string) => {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '—' : new Intl.DateTimeFormat(undefined, { day: '2-digit', month: 'short' }).format(date)
}
const errorText = (error: unknown) => apiMessage(error)

export function TrainerDashboard() {
  const [data, setData] = useState<DashboardData | null>(null)
  const [sessions, setSessions] = useState<Session[]>([])
  const [allSessions, setAllSessions] = useState<Session[]>([])
  const [showCreate, setShowCreate] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [drilldown, setDrilldown] = useState<'cohorts'|'sessions'|'upcoming'|'completed'|null>(null)
  const [drillItems, setDrillItems] = useState<Array<Course|Session>>([])
  const [drillLoading, setDrillLoading] = useState(false)
  const load = async () => {
    setLoading(true); setError('')
    try {
      const [dashboard, schedule, everything] = await Promise.all([
        api.get<DashboardData>('/trainer/dashboard'),
        api.get<Session[]>('/trainer/sessions', { params: { scope: 'UPCOMING' } }),
        api.get<Session[]>('/trainer/sessions', { params: { scope: 'ALL' } }),
      ])
      setData(dashboard.data)
      setSessions(Array.isArray(schedule.data) ? schedule.data : dashboard.data.upcomingSessions ?? [])
      setAllSessions(Array.isArray(everything.data) ? everything.data : [])
    } catch (e) { setError(errorText(e)) }
    finally { setLoading(false) }
  }
  useEffect(() => { void load() }, [])
  const filtered = useMemo(() => sessions.filter(s =>
    `${s.title} ${s.courseTitle ?? ''} ${s.trainingMode}`.toLowerCase().includes(search.toLowerCase())
  ), [sessions, search])
  const openDrilldown = async (kind: 'cohorts'|'sessions'|'upcoming'|'completed') => {
    setDrilldown(kind); setDrillItems([])
    if (kind === 'cohorts') {
      setDrillLoading(true)
      try { const { data } = await api.get<Course[]>(COHORTS); setDrillItems(Array.isArray(data) ? data : []) }
      catch (e) { setError(errorText(e)) } finally { setDrillLoading(false) }
      return
    }
    // Session counts come from the sessions already loaded (cohort sessions and events together).
    setDrillItems(kind === 'upcoming' ? sessions : kind === 'completed' ? allSessions.filter(x => x.status === 'COMPLETED') : allSessions)
  }
  const { user } = useAuth()
  return <div className="trainer-dashboard">
    <header className="trainer-dashboard__top">
      <div><p className="trainer-dashboard__eyebrow">TRAINER WORKSPACE</p><h1>Dashboard</h1></div>
      <label className="trainer-dashboard__search"><Search size={16}/><span className="sr-only">Search sessions</span><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search sessions, cohorts"/></label>
    </header>
    <section className="trainer-dashboard__welcome"><div><h2>Welcome back, {user?.name?.split(/\s+/)[0] || 'Trainer'}</h2><p>Your training activity and assigned work</p></div><button type="button" className="ui-button ui-button--primary" onClick={() => setShowCreate(v => !v)}><Plus size={16}/> Create session</button></section>
    {showCreate && <CreateSessionForm onCreated={() => { setShowCreate(false); void load() }} onCancel={() => setShowCreate(false)}/>}
    {error && <div className="trainer-dashboard__error" role="alert"><AlertCircle size={18}/><span>{error}</span><Button variant="ghost" size="small" onClick={() => void load()}>Retry</Button></div>}
    <section className="trainer-dashboard__stats" aria-label="Trainer statistics">
      <button type="button" className="trainer-dashboard__stat trainer-stat-button" onClick={() => void openDrilldown('cohorts')}><span className="trainer-dashboard__stat-icon"><BookOpen size={18}/></span><p>My cohorts</p><strong>{data?.courses.total ?? '—'}</strong><small>Click to view cohort details</small></button>
      <button type="button" className="trainer-dashboard__stat trainer-stat-button" onClick={() => void openDrilldown('sessions')}><span className="trainer-dashboard__stat-icon trainer-dashboard__stat-icon--neutral"><CalendarDays size={18}/></span><p>Total sessions</p><strong>{data ? allSessions.length : '—'}</strong><small>Click to view all sessions</small></button>
      <button type="button" className="trainer-dashboard__stat trainer-stat-button" onClick={() => void openDrilldown('upcoming')}><span className="trainer-dashboard__stat-icon"><Clock3 size={18}/></span><p>Upcoming sessions</p><strong>{data ? sessions.length : '—'}</strong><small>Click to view upcoming sessions</small></button>
      <button type="button" className="trainer-dashboard__stat trainer-stat-button" onClick={() => void openDrilldown('completed')}><span className="trainer-dashboard__stat-icon trainer-dashboard__stat-icon--warm"><CheckCircle2 size={18}/></span><p>Completed sessions</p><strong>{data ? allSessions.filter(x => x.status === 'COMPLETED').length : '—'}</strong><small>Click to view completed sessions</small></button>
    </section>
    {drilldown && <Card className="trainer-dashboard__drilldown"><CardHeader title={drilldown==='cohorts'?'My cohorts':drilldown==='completed'?'Completed sessions':drilldown==='upcoming'?'Upcoming sessions':'All sessions'} action={<Button variant="lite" onClick={()=>setDrilldown(null)}>Close</Button>}/><CardBody>{drillLoading?<p>Loading details…</p>:drillItems.length?drillItems.map(item=>('startAt' in item)?<div className="trainer-dashboard__drilldown-row" key={`s-${item.id}`}><div><Link to={`${paths.trainer}/sessions/${item.id}`}>{item.title}</Link><small>{item.courseTitle||'Standalone event'} · {dateTime(item.startAt)}</small></div><Badge tone={item.status==='COMPLETED'?'success':'neutral'}>{item.status}</Badge></div>:<div className="trainer-dashboard__drilldown-row" key={`c-${item.id}`}><div><Link to={`${paths.trainer}/cohorts`}>{item.title}</Link><small>{item.description||'No description'} · {item.trainingMode} · {item.status} · {item.startDate||'Start date not set'} – {item.endDate||'End date not set'}</small></div><Badge>{item.progressStatus}</Badge></div>):<p className="trainer-dashboard__empty">No records found.</p>}</CardBody></Card>}
    <section className="trainer-dashboard__hero"><div className="trainer-dashboard__hero-copy"><span className="trainer-dashboard__hero-label">YOUR SCHEDULE</span><h2>{loading ? 'Loading your schedule' : filtered[0]?.title ?? 'No upcoming sessions'}</h2><p>{filtered[0] ? `${filtered[0].courseTitle || 'Standalone event'} · ${dateTime(filtered[0].startAt)}` : 'Create a session for one of your cohorts to get started.'}</p>{filtered[0] && <div className="trainer-dashboard__hero-meta"><span><Clock3 size={14}/>{dateTime(filtered[0].startAt)}</span><span>{filtered[0].trainingMode === 'ONLINE' ? <Video size={14}/> : <MapPin size={14}/>} {filtered[0].trainingMode}</span></div>}</div><div className="trainer-dashboard__hero-side"><Link className="ui-button ui-button--primary" to={`${paths.trainer}/sessions`}>View sessions</Link></div></section>
    <section className="trainer-dashboard__columns">
      <Card><CardHeader title="Upcoming sessions" action={<Link className="trainer-dashboard__view-all" to={`${paths.trainer}/sessions`}>View all</Link>}/><CardBody>
        {loading ? <p className="trainer-dashboard__empty">Loading sessions…</p> : filtered.length ? <div className="trainer-dashboard__list">{filtered.slice(0,6).map(s => <Link to={`${paths.trainer}/sessions/${s.id}`} className="trainer-dashboard__session trainer-sessions-row--link" key={s.id}><div className="trainer-dashboard__date"><strong>{shortDate(s.startAt).split(' ')[0]}</strong><span>{shortDate(s.startAt).split(' ')[1]}</span></div><div className="trainer-dashboard__session-copy"><strong>{s.title}</strong><p>{s.courseTitle || 'Standalone event'}</p><small>{dateTime(s.startAt)} · {s.venue || s.meetingLink || 'Location not set'}</small><div className="trainer-dashboard__session-tags"><Badge>{s.trainingMode}</Badge><Badge tone={s.status === 'COMPLETED' ? 'complete' : 'success'}>{s.status}</Badge>{s.capacity != null && <span className="trainer-dashboard__capacity">Capacity: {s.capacity}</span>}</div></div></Link>)}</div> : <p className="trainer-dashboard__empty">{error ? 'Could not load sessions.' : 'No upcoming sessions. Create one to get started.'}</p>}
      </CardBody></Card>
      <Card><CardHeader title="Learner progress" action={<Link className="trainer-dashboard__view-all" to={`${paths.trainer}/progress`}>View all learners</Link>}/><CardBody>{data ? <div className="trainer-dashboard__list"><article className="trainer-dashboard__course"><span className="trainer-dashboard__course-icon"><Users size={17}/></span><div className="trainer-dashboard__course-copy"><strong>{data.learners.distinctLearners} learners</strong><p>{data.learners.totalAssignments} course and event assignments</p><div className="trainer-dashboard__session-tags"><Badge>{data.learners.notStarted} not started</Badge><Badge>{data.learners.inProgress} in progress</Badge><Badge tone="success">{data.learners.completed} completed</Badge></div><p>{data.learners.completionRate}% completion rate</p></div></article></div> : <p className="trainer-dashboard__empty">Learner information will appear here.</p>}</CardBody></Card>
    </section>
    <div className="trainer-dashboard__updated"><Link to={`${paths.trainer}/sessions/past`}><History size={15}/> View past sessions</Link></div>
  </div>
}

function CreateSessionForm({ onCreated, onCancel }: { onCreated: () => void; onCancel: () => void }) {
  const [courses, setCourses] = useState<Course[]>([])
  const [courseId, setCourseId] = useState('')
  const [title, setTitle] = useState('')
  const [mode, setMode] = useState<'ONLINE' | 'OFFLINE'>('ONLINE')
  const [venue, setVenue] = useState('')
  const [meetingLink, setMeetingLink] = useState('')
  const [description, setDescription] = useState('')
  const [startAt, setStartAt] = useState('')
  const [endAt, setEndAt] = useState('')
  const [capacity, setCapacity] = useState('30')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  useEffect(() => {
    api.get<Course[]>('/trainer/courses').then(({ data }) => {
      const available = Array.isArray(data) ? data.filter(c => c.status !== 'ARCHIVED') : []
      setCourses(available)
      const firstCourse = available[0]
      if (firstCourse) setCourseId(String(firstCourse.id))
    }).catch(e => setError(errorText(e)))
  }, [])
  const chooseCourse = (id: string) => setCourseId(id)
  // A session inside a cohort always uses the cohort's mode. Only a standalone event chooses its own.
  const selectedCourse = courses.find(c => String(c.id) === courseId)
  const effectiveMode: 'ONLINE' | 'OFFLINE' = selectedCourse ? (selectedCourse.trainingMode === 'OFFLINE' ? 'OFFLINE' : 'ONLINE') : mode
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError('')
    if (!title.trim() || !startAt || !endAt) { setError('Please complete all required fields.'); return }
    if (effectiveMode === 'ONLINE' && !/^https?:\/\/\S+$/i.test(meetingLink.trim())) { setError('Enter a valid online meeting link starting with http:// or https://.'); return }
    if (effectiveMode === 'OFFLINE' && !venue.trim()) { setError('Enter the venue for this offline session.'); return }
    const start = new Date(startAt); const end = new Date(endAt)
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end <= start) { setError('End time must be after start time.'); return }
    const seats = capacity.trim() ? Number(capacity) : null
    if (seats !== null && (!Number.isInteger(seats) || seats < 1)) { setError('Capacity must be a positive whole number.'); return }
    try {
      setLoading(true)
      await api.post(courseId ? `/trainer/courses/${courseId}/sessions` : '/trainer/events', {
        title: title.trim(), description: description.trim() || null,
        ...(selectedCourse ? {} : { trainingMode: mode }),
        venue: effectiveMode === 'OFFLINE' ? venue.trim() : null,
        meetingLink: effectiveMode === 'ONLINE' ? meetingLink.trim() : null,
        startAt: start.toISOString(), endAt: end.toISOString(), capacity: seats,
      })
      onCreated()
    } catch (e) { setError(errorText(e)) }
    finally { setLoading(false) }
  }
  return <Card><CardHeader title="Create new session" description="Schedule a session for one of your cohorts, or leave the cohort empty to create a standalone event." action={<div className="trainer-cohort-tags"><Link className="ui-button" to={`${paths.trainer}/cohorts`}>Create / list cohorts</Link><button type="button" className="ui-button ui-button--ghost" onClick={onCancel}><X size={16}/> Close</button></div>}/><CardBody>
    <form className="trainer-create-session" onSubmit={submit}>
      <label><span>Cohort (optional)</span><select value={courseId} onChange={e => chooseCourse(e.target.value)}><option value="">No cohort - standalone event</option>{courses.map(c => <option key={c.id} value={c.id}>{c.title}</option>)}</select></label>
      <label><span>Session title *</span><input value={title} onChange={e => setTitle(e.target.value)} maxLength={200} required placeholder="Enter session title"/></label>
      <label><span>Description</span><textarea value={description} onChange={e => setDescription(e.target.value)} maxLength={5000} rows={3} placeholder="What will this session cover?"/></label>
      {selectedCourse ? <label><span>Session mode</span><input value={effectiveMode === 'ONLINE' ? 'Online (set by the cohort)' : 'Offline (set by the cohort)'} readOnly disabled/></label> : <label><span>Session mode *</span><select value={mode} onChange={e => setMode(e.target.value as 'ONLINE' | 'OFFLINE')}><option value="ONLINE">Online</option><option value="OFFLINE">Offline</option></select></label>}
      {effectiveMode === 'ONLINE' ? <label><span>Meeting link *</span><input type="url" value={meetingLink} onChange={e => setMeetingLink(e.target.value)} required placeholder="https://meet.google.com/..."/></label> : <label><span>Venue *</span><input value={venue} onChange={e => setVenue(e.target.value)} maxLength={150} required placeholder="Building, room or training centre"/></label>}
      <div className="trainer-create-session__grid"><label><span>Start date and time *</span><input type="datetime-local" value={startAt} onChange={e => setStartAt(e.target.value)} required/></label><label><span>End date and time *</span><input type="datetime-local" value={endAt} onChange={e => setEndAt(e.target.value)} required/></label></div>
      <label><span>Capacity</span><input type="number" min="1" step="1" value={capacity} onChange={e => setCapacity(e.target.value)}/></label>
      {error && <p className="trainer-create-session__error" role="alert">{error}</p>}
      <div className="trainer-create-session__actions"><button type="button" className="ui-button" onClick={onCancel}>Cancel</button><button type="submit" className="ui-button ui-button--primary" disabled={loading}>{loading ? 'Creating…' : 'Create session'}</button></div>
      {!courseId && <p className="trainer-dashboard__empty">No cohort selected: this will be created as a standalone event that is not linked to any cohort.</p>}
    </form>
  </CardBody></Card>
}

function SessionList({ scope, refreshKey }: { scope: 'UPCOMING' | 'PAST'; refreshKey: number }) {
  const [sessions, setSessions] = useState<Session[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  useEffect(() => {
    let active = true
    setLoading(true); setError('')
    api.get<Session[]>('/trainer/sessions', { params: { scope } })
      .then(({ data }) => { if (active) setSessions(Array.isArray(data) ? data : []) })
      .catch(e => { if (active) setError(errorText(e)) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [scope, refreshKey])
  const filtered = sessions.filter(s => `${s.title} ${s.courseTitle ?? ''} ${s.trainingMode} ${s.status}`.toLowerCase().includes(search.toLowerCase()))
  return <Card><CardHeader title={scope === 'UPCOMING' ? 'Upcoming sessions' : 'Past sessions'} description={scope === 'UPCOMING' ? 'Sessions scheduled for the future.' : 'Completed, cancelled and elapsed sessions.'}/><CardBody>
    <label className="trainer-dashboard__search trainer-sessions__search"><Search size={16}/><span className="sr-only">Search sessions</span><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search sessions, cohorts"/></label>
    {loading ? <p className="trainer-dashboard__empty">Loading sessions…</p> : error ? <div className="trainer-dashboard__error" role="alert">{error}</div> : filtered.length ? <div className="trainer-sessions-list">{filtered.map(s => <Link to={`${paths.trainer}/sessions/${s.id}`} className="trainer-sessions-row trainer-sessions-row--link" key={s.id}><div className="trainer-dashboard__date"><strong>{shortDate(s.startAt).split(' ')[0]}</strong><span>{shortDate(s.startAt).split(' ')[1]}</span></div><div className="trainer-dashboard__session-copy"><strong>{s.title}</strong><p>{s.courseTitle || 'Standalone event'}</p><small>{dateTime(s.startAt)} · {s.venue || s.meetingLink || 'Location not set'}</small></div><Badge>{s.trainingMode}</Badge><Badge tone={s.status === 'COMPLETED' ? 'success' : 'neutral'}>{s.status}</Badge></Link>)}</div> : <p className="trainer-dashboard__empty">{scope === 'UPCOMING' ? 'No upcoming sessions are scheduled.' : 'No past sessions found.'}</p>}
  </CardBody></Card>
}

export function TrainerSessionsPage() {
  const [showCreateForm, setShowCreateForm] = useState(false)
  const [refreshKey, setRefreshKey] = useState(0)
  const handleCreated = () => { setShowCreateForm(false); setRefreshKey(v => v + 1) }
  return <div className="workspace-stack trainer-page">
    <header className="workspace-intro trainer-sessions-page__header"><div><h1>My sessions</h1><p>Create and manage cohort training sessions.</p><Link to={`${paths.trainer}/cohorts`}>Create or manage cohorts</Link></div><div className="trainer-sessions-page__actions"><ButtonLink variant="lite" to={`${paths.trainer}/sessions/past`}><History size={16}/> Past sessions</ButtonLink><button className="ui-button ui-button--primary" type="button" onClick={() => setShowCreateForm(v => !v)}><Plus size={16}/> Create session</button></div></header>
    {showCreateForm && <CreateSessionForm onCreated={handleCreated} onCancel={() => setShowCreateForm(false)}/>}
    <SessionList scope="UPCOMING" refreshKey={refreshKey}/>
  </div>
}

export function TrainerHistoryPage() {
  return <div className="workspace-stack trainer-page"><header className="workspace-intro"><Link to={`${paths.trainer}/sessions`} className="trainer-workflow-back"><ArrowLeft size={15}/> Back to My sessions</Link><h1>Past sessions</h1><p>Review completed, cancelled and earlier training sessions.</p></header><SessionList scope="PAST" refreshKey={0}/></div>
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
        if (!controller.signal.aborted) setError(errorText(e))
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
