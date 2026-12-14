import { useCallback, useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { BookOpen, ExternalLink, FileText, Pencil, Plus, Trash2 } from 'lucide-react'
import { paths } from '@/app/paths'
import { Badge, Button, Card, CardBody, CardHeader } from '@/components/ui'
import { api } from '@/services/api'
import { AssignLearners } from './AssignLearners'
import { COHORTS, PROGRESS_VALUES, apiMessage, formatDateTime, label } from './trainer-utils'
import type { EnrollmentRow, ProgressStatus, Session } from './trainer-utils'
import './trainer-extras.css'

type CohortStatus = 'DRAFT' | 'PUBLISHED' | 'ARCHIVED'
type Cohort = {
  id: number
  title: string
  description?: string | null
  trainingMode: 'ONLINE' | 'OFFLINE'
  status: CohortStatus
  progressStatus: ProgressStatus
  location?: { id: number; name: string } | null
  startDate?: string | null
  endDate?: string | null
  durationHours?: number | null
}
type Location = { id: number; name: string; address?: string; city?: string }
type Content = { id: number; courseId: number; title: string; contentUrl: string; durationMinutes?: number | null; sequenceNo: number }

const statusTone = (status: string) => (status === 'PUBLISHED' ? 'success' : status === 'ARCHIVED' ? 'warning' : 'neutral')

export function TrainerCohortsPage() {
  const [items, setItems] = useState<Cohort[]>([])
  const [locations, setLocations] = useState<Location[]>([])
  const [selected, setSelected] = useState<Cohort | null>(null)
  const [contents, setContents] = useState<Content[]>([])
  const [sessions, setSessions] = useState<Session[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // cohort form
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<Cohort | null>(null)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [mode, setMode] = useState<'ONLINE' | 'OFFLINE'>('ONLINE')
  const [locationId, setLocationId] = useState('')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [duration, setDuration] = useState('')
  const [initialStatus, setInitialStatus] = useState<'DRAFT' | 'PUBLISHED'>('DRAFT')

  // learning content form
  const [contentTitle, setContentTitle] = useState('')
  const [contentUrl, setContentUrl] = useState('')
  const [contentDuration, setContentDuration] = useState('')
  const [editContent, setEditContent] = useState<number | null>(null)

  const load = useCallback(async () => {
    setLoading(true); setError('')
    try {
      const [cohorts, places] = await Promise.all([api.get<Cohort[]>(COHORTS), api.get<Location[]>('/locations')])
      const list = Array.isArray(cohorts.data) ? cohorts.data : []
      setItems(list)
      setLocations(Array.isArray(places.data) ? places.data : [])
      setSelected((current) => (current ? list.find((c) => c.id === current.id) ?? null : null))
    } catch (e) {
      setError(apiMessage(e))
    } finally {
      setLoading(false)
    }
  }, [])
  useEffect(() => { void load() }, [load])

  const loadDetails = async (cohort: Cohort) => {
    setContents([]); setSessions([])
    try {
      const requests: Promise<unknown>[] = [
        api.get<Session[]>(`${COHORTS}/${cohort.id}/sessions`).then(({ data }) => setSessions(Array.isArray(data) ? data : [])),
      ]
      if (cohort.trainingMode === 'ONLINE') {
        requests.push(api.get<Content[]>(`${COHORTS}/${cohort.id}/contents`).then(({ data }) => setContents(Array.isArray(data) ? data : [])))
      }
      await Promise.all(requests)
    } catch (e) {
      setError(apiMessage(e))
    }
  }
  const openCohort = (cohort: Cohort) => { setSelected(cohort); void loadDetails(cohort) }

  const openForm = (cohort?: Cohort) => {
    setEditing(cohort ?? null)
    setTitle(cohort?.title ?? '')
    setDescription(cohort?.description ?? '')
    setMode(cohort?.trainingMode ?? 'ONLINE')
    setLocationId(cohort?.location?.id ? String(cohort.location.id) : '')
    setStartDate(cohort?.startDate ?? '')
    setEndDate(cohort?.endDate ?? '')
    setDuration(cohort?.durationHours != null ? String(cohort.durationHours) : '')
    setInitialStatus('DRAFT')
    setShowForm(true)
  }

  const save = async (event: FormEvent) => {
    event.preventDefault(); setError('')
    if (mode === 'OFFLINE' && !locationId) { setError('Select a location for an offline cohort.'); return }
    if (startDate && endDate && endDate < startDate) { setError('End date must not be before the start date.'); return }
    const payload = {
      title: title.trim(),
      description: description.trim() || null,
      trainingMode: mode,
      locationId: mode === 'OFFLINE' ? Number(locationId) : null,
      startDate: startDate || null,
      endDate: endDate || null,
      durationHours: duration ? Number(duration) : null,
    }
    try {
      if (editing) await api.put(`${COHORTS}/${editing.id}`, payload)
      else await api.post(COHORTS, { ...payload, status: initialStatus })
      setShowForm(false)
      await load()
      if (editing && selected?.id === editing.id) void loadDetails({ ...selected, trainingMode: mode })
    } catch (e) {
      setError(apiMessage(e))
    }
  }

  const changeStatus = async (cohort: Cohort, status: CohortStatus) => {
    if (status === 'ARCHIVED' && !window.confirm(`Archive cohort “${cohort.title}”? It will disappear from the catalogue and become read-only.`)) return
    setError('')
    try { await api.patch(`${COHORTS}/${cohort.id}/status`, { status }); await load() } catch (e) { setError(apiMessage(e)) }
  }

  const changeProgress = async (cohort: Cohort, status: ProgressStatus) => {
    setError('')
    try { await api.patch(`${COHORTS}/${cohort.id}/progress`, { status }); await load() } catch (e) { setError(apiMessage(e)) }
  }

  const remove = async (cohort: Cohort) => {
    if (!window.confirm(`Delete cohort “${cohort.title}”? Cohorts with sessions, content or learners must be archived instead.`)) return
    setError('')
    try {
      await api.delete(`${COHORTS}/${cohort.id}`)
      if (selected?.id === cohort.id) setSelected(null)
      await load()
    } catch (e) {
      setError(apiMessage(e))
    }
  }

  const resetContentForm = () => { setContentTitle(''); setContentUrl(''); setContentDuration(''); setEditContent(null) }
  const saveContent = async (event: FormEvent) => {
    event.preventDefault()
    if (!selected) return
    setError('')
    const body = { title: contentTitle.trim(), contentUrl: contentUrl.trim(), durationMinutes: contentDuration ? Number(contentDuration) : null }
    try {
      if (editContent) await api.put(`${COHORTS}/${selected.id}/contents/${editContent}`, body)
      else await api.post(`${COHORTS}/${selected.id}/contents`, body)
      resetContentForm()
      await loadDetails(selected)
    } catch (e) {
      setError(apiMessage(e))
    }
  }
  const deleteContent = async (id: number) => {
    if (!selected || !window.confirm('Delete this cohort content?')) return
    try { await api.delete(`${COHORTS}/${selected.id}/contents/${id}`); await loadDetails(selected) } catch (e) { setError(apiMessage(e)) }
  }

  const archived = selected?.status === 'ARCHIVED'

  return <div className="workspace-stack trainer-page">
    <header className="workspace-intro trainer-sessions-page__header">
      <div><h1>My cohorts</h1><p>Create, publish and manage your training cohorts, their content and their learners.</p></div>
      <Button onClick={() => openForm()}><Plus size={16} /> Create cohort</Button>
    </header>
    {error && <p className="trainer-workflow-message trainer-workflow-message--error" role="alert">{error}</p>}

    {showForm && <Card>
      <CardHeader title={editing ? 'Update cohort' : 'Create cohort'} action={<Button variant="lite" onClick={() => setShowForm(false)}>Close</Button>} />
      <CardBody>
        <form className="trainer-cohort-form" onSubmit={save}>
          <label>Cohort name *<input required maxLength={200} value={title} onChange={(e) => setTitle(e.target.value)} /></label>
          <label>Description<textarea rows={3} maxLength={5000} value={description} onChange={(e) => setDescription(e.target.value)} /></label>
          <label>Mode
            <select value={mode} onChange={(e) => setMode(e.target.value as 'ONLINE' | 'OFFLINE')}>
              <option value="ONLINE">Online</option><option value="OFFLINE">Offline</option>
            </select>
          </label>
          {mode === 'OFFLINE' && <label>Location *
            <select required value={locationId} onChange={(e) => setLocationId(e.target.value)}>
              <option value="">Select location</option>
              {locations.map((l) => <option key={l.id} value={l.id}>{l.name}{l.city ? ` — ${l.city}` : ''}</option>)}
            </select>
          </label>}
          <div className="trainer-cohort-form__row">
            <label>Start date<input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} /></label>
            <label>End date<input type="date" min={startDate || undefined} value={endDate} onChange={(e) => setEndDate(e.target.value)} /></label>
            <label>Duration (hours)<input type="number" min="0" step="0.25" value={duration} onChange={(e) => setDuration(e.target.value)} /></label>
          </div>
          {!editing && <label>Initial status
            <select value={initialStatus} onChange={(e) => setInitialStatus(e.target.value as 'DRAFT' | 'PUBLISHED')}>
              <option value="DRAFT">Draft (only you can see it)</option>
              <option value="PUBLISHED">Published (learners can be assigned)</option>
            </select>
          </label>}
          <div className="trainer-cohort-form__actions">
            <Button type="button" variant="lite" onClick={() => setShowForm(false)}>Cancel</Button>
            <Button type="submit">{editing ? 'Save changes' : 'Create cohort'}</Button>
          </div>
        </form>
      </CardBody>
    </Card>}

    {loading ? <p>Loading cohorts…</p> : items.length === 0
      ? <Card><CardBody>No cohorts found. Create your first cohort.</CardBody></Card>
      : <div className="trainer-cohort-grid">{items.map((c) => <Card key={c.id}><CardBody>
        <button className="trainer-cohort-open" onClick={() => openCohort(c)}>
          <span className="trainer-cohort-icon"><BookOpen /></span>
          <strong>{c.title}</strong>
          <span>{c.description || 'No description provided'}</span>
          <span className="trainer-cohort-tags"><Badge>{c.trainingMode}</Badge><Badge tone={statusTone(c.status)}>{c.status}</Badge></span>
        </button>
        <div className="trainer-cohort-actions">
          <Button variant="lite" onClick={() => openForm(c)} disabled={c.status === 'ARCHIVED'}><Pencil size={14} /> Edit</Button>
          {c.status === 'DRAFT' && <Button variant="lite" onClick={() => void changeStatus(c, 'PUBLISHED')}>Publish</Button>}
          {c.status === 'PUBLISHED' && <Button variant="lite" onClick={() => void changeStatus(c, 'DRAFT')}>Unpublish</Button>}
          {c.status !== 'ARCHIVED' && <Button variant="lite" onClick={() => void changeStatus(c, 'ARCHIVED')}>Archive</Button>}
          {c.status === 'ARCHIVED' && <Button variant="lite" onClick={() => void changeStatus(c, 'DRAFT')}>Restore</Button>}
          <Button variant="lite" onClick={() => void remove(c)}><Trash2 size={14} /> Delete</Button>
        </div>
      </CardBody></Card>)}</div>}

    {selected && <Card>
      <CardHeader title={selected.title} description="Cohort details, learning content, sessions and learners" action={<Button variant="lite" onClick={() => setSelected(null)}>Close details</Button>} />
      <CardBody>
        <div className="trainer-cohort-detail">
          <p>{selected.description || 'No description provided.'}</p>
          <span><b>Mode:</b> {selected.trainingMode}</span>
          <span><b>Status:</b> {selected.status}</span>
          <span><b>Location:</b> {selected.location?.name ?? '—'}</span>
          <span><b>Dates:</b> {selected.startDate || '—'} to {selected.endDate || '—'}</span>
          <span><b>Duration:</b> {selected.durationHours ?? '—'} hours</span>
        </div>
        <label className="trainer-inline-select">Cohort progress
          <select value={selected.progressStatus} disabled={archived} onChange={(e) => void changeProgress(selected, e.target.value as ProgressStatus)}>
            {PROGRESS_VALUES.map((p) => <option key={p} value={p}>{label(p)}</option>)}
          </select>
        </label>

        <h3>Sessions</h3>
        <div className="trainer-cohort-sessions">
          {sessions.length === 0 ? <p>No sessions scheduled yet. Use “Create session” on My sessions.</p>
            : sessions.map((s) => <Link key={s.id} to={`${paths.trainer}/sessions/${s.id}`}>
              <span>{s.title}<br /><small>{formatDateTime(s.startAt)} · {s.trainingMode}</small></span>
              <Badge tone={s.status === 'COMPLETED' ? 'success' : 'neutral'}>{s.status}</Badge>
            </Link>)}
        </div>

        <h3>Learning content</h3>
        {selected.trainingMode === 'OFFLINE'
          ? <p>Recorded content management is currently supported for online cohorts only.</p>
          : <>
            <form className="trainer-cohort-content-form" onSubmit={saveContent}>
              <input required maxLength={200} placeholder="Content title" value={contentTitle} onChange={(e) => setContentTitle(e.target.value)} />
              <input required type="url" placeholder="https:// resource URL" value={contentUrl} onChange={(e) => setContentUrl(e.target.value)} />
              <input type="number" min="1" placeholder="Minutes" value={contentDuration} onChange={(e) => setContentDuration(e.target.value)} />
              <Button type="submit" disabled={archived}>{editContent ? 'Update content' : 'Add content'}</Button>
            </form>
            {editContent && <Button variant="lite" onClick={resetContentForm}>Cancel editing</Button>}
            {contents.map((item) => <div className="trainer-cohort-content-row" key={item.id}>
              <FileText size={17} />
              <div><strong>{item.sequenceNo}. {item.title}</strong><small>{item.durationMinutes ?? '—'} min</small></div>
              <a href={item.contentUrl} target="_blank" rel="noreferrer" aria-label={`Open ${item.title}`}><ExternalLink size={15} /></a>
              <Button variant="lite" onClick={() => { setEditContent(item.id); setContentTitle(item.title); setContentUrl(item.contentUrl); setContentDuration(item.durationMinutes ? String(item.durationMinutes) : '') }}>Edit</Button>
              <Button variant="lite" onClick={() => void deleteContent(item.id)} aria-label={`Delete ${item.title}`}><Trash2 size={14} /></Button>
            </div>)}
            {contents.length === 0 && <p>No content added yet.</p>}
          </>}

        <h3>Learners</h3>
        <AssignLearners kind="cohort" targetId={selected.id} canAssign={selected.status === 'PUBLISHED'}
          blockedReason={archived ? 'Archived cohorts cannot receive new learners. Restore the cohort first.' : 'Publish this cohort to assign learners to it.'} />
      </CardBody>
    </Card>}
  </div>
}

export function TrainerProgressPage() {
  const [rows, setRows] = useState<EnrollmentRow[]>([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<'ALL' | ProgressStatus>('ALL')
  const [saving, setSaving] = useState<number | null>(null)

  useEffect(() => {
    api.get<EnrollmentRow[]>('/trainer/enrollments')
      .then(({ data }) => setRows(Array.isArray(data) ? data : []))
      .catch((e) => setError(apiMessage(e)))
      .finally(() => setLoading(false))
  }, [])

  const update = async (row: EnrollmentRow, status: ProgressStatus) => {
    setSaving(row.enrollmentId); setError('')
    try {
      const { data } = await api.patch<EnrollmentRow>(`/trainer/enrollments/${row.enrollmentId}/progress`, { status })
      setRows((old) => old.map((r) => (r.enrollmentId === row.enrollmentId ? data : r)))
    } catch (e) {
      setError(apiMessage(e))
    } finally {
      setSaving(null)
    }
  }

  const shown = filter === 'ALL' ? rows : rows.filter((r) => r.progressStatus === filter)
  return <div className="workspace-stack trainer-page">
    <header className="workspace-intro"><h1>Learner progress</h1><p>Track and update learner completion across your cohorts and events.</p></header>
    <div className="trainer-progress-filters">
      {(['ALL', ...PROGRESS_VALUES] as const).map((s) => <Button key={s} variant={filter === s ? 'primary' : 'lite'} onClick={() => setFilter(s)}>{label(s)}</Button>)}
    </div>
    <Card>
      <CardHeader title={`${shown.length} learner assignments`} />
      <CardBody>
        {error && <p role="alert" className="trainer-workflow-message trainer-workflow-message--error">{error}</p>}
        {loading ? <p>Loading learner progress…</p> : shown.length ? shown.map((r) => <div className="trainer-progress-row" key={r.enrollmentId}>
          <div><strong>{r.learnerName}</strong><small>{r.learnerEmail}</small></div>
          <span>{r.courseTitle || r.sessionTitle || 'Learning assignment'}{r.type === 'EVENT' ? ' (event)' : ''}</span>
          <label className="trainer-inline-select">
            <span className="sr-only">Progress for {r.learnerName}</span>
            <select value={r.progressStatus} disabled={saving === r.enrollmentId} onChange={(e) => void update(r, e.target.value as ProgressStatus)}>
              {PROGRESS_VALUES.map((p) => <option key={p} value={p}>{label(p)}</option>)}
            </select>
          </label>
          <small>{r.completedAt ? `Completed ${new Date(r.completedAt).toLocaleDateString()}` : `Assigned ${new Date(r.assignedAt).toLocaleDateString()}`}</small>
        </div>) : <p>No learner assignments found.</p>}
      </CardBody>
    </Card>
  </div>
}
