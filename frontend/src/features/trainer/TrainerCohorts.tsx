import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { BookOpen, Pencil, Plus, Trash2 } from 'lucide-react'
import { paths } from '@/app/paths'
import { Badge, Button, Card, CardBody, CardHeader } from '@/components/ui'
import { api } from '@/services/api'
import { CohortForm, statusTone } from './CohortForm'
import type { Cohort, CohortStatus, Location } from './CohortForm'
import { COHORTS, PROGRESS_VALUES, apiMessage, label } from './trainer-utils'
import type { EnrollmentRow, ProgressStatus } from './trainer-utils'
import './trainer-extras.css'

/** My cohorts: one card per cohort. Click a card to open its own details page (/trainer/cohorts/:id). */
export function TrainerCohortsPage() {
  const [items, setItems] = useState<Cohort[]>([])
  const [locations, setLocations] = useState<Location[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<Cohort | null>(null)

  const load = useCallback(async () => {
    setLoading(true); setError('')
    try {
      const [cohorts, places] = await Promise.all([api.get<Cohort[]>(COHORTS), api.get<Location[]>('/trainer/locations')])
      setItems(Array.isArray(cohorts.data) ? cohorts.data : [])
      setLocations(Array.isArray(places.data) ? places.data : [])
    } catch (e) {
      setError(apiMessage(e))
    } finally {
      setLoading(false)
    }
  }, [])
  useEffect(() => { void load() }, [load])

  const openForm = (cohort?: Cohort) => { setEditing(cohort ?? null); setShowForm(true) }

  const changeStatus = async (cohort: Cohort, status: CohortStatus) => {
    if (status === 'ARCHIVED' && !window.confirm(`Archive cohort “${cohort.title}”? It will disappear from the catalogue and become read-only.`)) return
    setError('')
    try { await api.patch(`${COHORTS}/${cohort.id}/status`, { status }); await load() } catch (e) { setError(apiMessage(e)) }
  }

  const remove = async (cohort: Cohort) => {
    if (!window.confirm(`Delete cohort “${cohort.title}”? Cohorts with sessions, content or learners must be archived instead.`)) return
    setError('')
    try { await api.delete(`${COHORTS}/${cohort.id}`); await load() } catch (e) { setError(apiMessage(e)) }
  }

  return <div className="workspace-stack trainer-page">
    <header className="workspace-intro trainer-sessions-page__header">
      <div><h1>My cohorts</h1><p>Create, publish and manage your training cohorts. Open a cohort to see its content, sessions and learners.</p></div>
      <Button onClick={() => openForm()}><Plus size={16} /> Create cohort</Button>
    </header>
    {error && <p className="trainer-workflow-message trainer-workflow-message--error" role="alert">{error}</p>}

    {showForm && <CohortForm key={editing?.id ?? 'new'} cohort={editing} locations={locations}
      onCancel={() => setShowForm(false)} onSaved={() => { setShowForm(false); void load() }} />}

    {loading ? <p>Loading cohorts…</p> : items.length === 0
      ? <Card><CardBody>No cohorts found. Create your first cohort.</CardBody></Card>
      : <div className="trainer-cohort-grid">{items.map((c) => <Card key={c.id}><CardBody>
        <Link className="trainer-cohort-open" to={`${paths.trainer}/cohorts/${c.id}`} aria-label={`Open ${c.title}`}>
          <span className="trainer-cohort-icon"><BookOpen /></span>
          <strong>{c.title}</strong>
          <span>{c.description || 'No description provided'}</span>
          <span className="trainer-cohort-tags"><Badge>{c.trainingMode}</Badge><Badge tone={statusTone(c.status)}>{c.status}</Badge></span>
        </Link>
        <div className="trainer-cohort-actions">
          <Button variant="lite" onClick={() => openForm(c)} disabled={c.status === 'ARCHIVED'}><Pencil size={14} /> Edit</Button>
          {c.status === 'DRAFT' && <Button variant="lite" onClick={() => void changeStatus(c, 'PUBLISHED')}>Publish</Button>}
          {c.status === 'PUBLISHED' && <Button variant="lite" onClick={() => void changeStatus(c, 'DRAFT')}>Unpublish</Button>}
          {c.status !== 'ARCHIVED' && <Button variant="lite" onClick={() => void changeStatus(c, 'ARCHIVED')}>Archive</Button>}
          {c.status === 'ARCHIVED' && <Button variant="lite" onClick={() => void changeStatus(c, 'DRAFT')}>Restore</Button>}
          <Button variant="lite" onClick={() => void remove(c)}><Trash2 size={14} /> Delete</Button>
        </div>
      </CardBody></Card>)}</div>}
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
