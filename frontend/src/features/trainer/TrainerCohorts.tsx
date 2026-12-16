import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { BookOpen, Pencil, Plus, Search, Trash2 } from 'lucide-react'
import { paths } from '@/app/paths'
import { Badge, Button, Card, CardBody, CardHeader, Input, Spinner } from '@/components/ui'
import { api } from '@/services/api'
import { CohortForm, statusTone } from './CohortForm'
import type { Cohort, CohortStatus, Location } from './CohortForm'
import { COHORTS, PROGRESS_VALUES, apiMessage, formatDate, label } from './trainer-utils'
import type { EnrollmentRow, ProgressStatus } from './trainer-utils'
import './trainer-extras.css'
import './trainer-catalog.css'


export function TrainerCohortsPage() {
  const [items, setItems] = useState<Cohort[]>([])
  const [locations, setLocations] = useState<Location[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [locationsError, setLocationsError] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<Cohort | null>(null)
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [mode, setMode] = useState('')
  const [saving, setSaving] = useState<number | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const { data } = await api.get<Cohort[]>(COHORTS)
      setItems(data)
    } catch (e) {
      setError(apiMessage(e))
    } finally {
      setLoading(false)
    }
  }, [])
  useEffect(() => { void load() }, [load])

  useEffect(() => {
    const controller = new AbortController()
    void api.get<Location[]>('/trainer/locations', { signal: controller.signal })
      .then(({ data }) => { if (!controller.signal.aborted) setLocations(data) })
      .catch(() => {
        if (!controller.signal.aborted) setLocationsError('Locations could not be loaded. Refresh the page to select an offline location.')
      })
    return () => controller.abort()
  }, [])

  function openForm(cohort?: Cohort) {
    setEditing(cohort ?? null)
    setShowForm(true)
  }

  async function updateCohort(cohort: Cohort, nextStatus?: CohortStatus) {
    if (nextStatus === 'ARCHIVED' && !window.confirm('Archive “' + cohort.title + '”? Learners will no longer see it in the catalog.')) return
    if (!nextStatus && !window.confirm('Delete “' + cohort.title + '”? Cohorts with sessions, content or learners must be archived instead.')) return

    setSaving(cohort.id)
    setError('')
    try {
      const endpoint = COHORTS + '/' + cohort.id
      if (nextStatus) await api.patch(endpoint + '/status', { status: nextStatus })
      else await api.delete(endpoint)
      await load()
    } catch (e) {
      setError(apiMessage(e))
    } finally {
      setSaving(null)
    }
  }

  const term = search.trim().toLowerCase()
  const filtered = items.filter((cohort) =>
    (!mode || cohort.trainingMode === mode) && (!status || cohort.status === status) &&
    [cohort.title, cohort.description, cohort.location?.name].some((value) => value?.toLowerCase().includes(term)),
  )
  const hasFilters = Boolean(term || mode || status)

  return (
    <div className="workspace-stack trainer-page">
      <header className="workspace-intro trainer-sessions-page__header">
        <div><h1>My cohorts</h1><p>Manage sessions, learning content and enrollment for your cohorts.</p></div>
        <Button aria-expanded={showForm} onClick={() => openForm()}><Plus size={16} /> Create cohort</Button>
      </header>

      {error && (
        <div className="trainer-dashboard__error" role="alert">
          <span>{error}</span>
          <Button variant="lite" size="small" onClick={() => void load()}>Reload cohorts</Button>
        </div>
      )}

      {showForm && (
        <>
          {locationsError && <p className="trainer-workflow-message" role="status">{locationsError}</p>}
          <CohortForm key={editing?.id ?? 'new'} cohort={editing} locations={locations}
            onCancel={() => setShowForm(false)} onSaved={() => { setShowForm(false); void load() }} />
        </>
      )}

      <div className="trainer-catalog-filters trainer-catalog-filters--standalone">
        <Input type="search" label="Search cohorts" leading={<Search size={16} />} value={search}
          onChange={(event) => setSearch(event.target.value)} placeholder="Cohort or location" />
        <div className="trainer-catalog-select">
            <label htmlFor="cohort-filter-mode">Training mode</label>
            <select id="cohort-filter-mode" value={mode} onChange={(event) => setMode(event.target.value)}>
            <option value="">All modes</option>
            <option value="ONLINE">Online</option>
            <option value="OFFLINE">Classroom</option>
          </select>
        </div>
        <div className="trainer-catalog-select">
            <label htmlFor="cohort-filter-status">Status</label>
            <select id="cohort-filter-status" value={status} onChange={(event) => setStatus(event.target.value)}>
            <option value="">All statuses</option>
            <option value="DRAFT">Draft</option>
            <option value="PUBLISHED">Published</option>
            <option value="ARCHIVED">Archived</option>
          </select>
        </div>
      </div>

      {loading ? <Spinner label="Loading cohorts" /> : filtered.length > 0 ? (
        <>
          <p className="trainer-catalog-count" role="status">{filtered.length} {filtered.length === 1 ? 'cohort' : 'cohorts'}</p>
          <div className="trainer-cohort-grid">
            {filtered.map((cohort) => (
              <Card key={cohort.id} className="trainer-catalog-cohort">
                <CardBody>
                  <Link className="trainer-cohort-open" to={paths.trainer + '/cohorts/' + cohort.id}>
                    <span className="trainer-cohort-icon"><BookOpen size={19} aria-hidden="true" /></span>
                    <strong>{cohort.title}</strong>
                    {cohort.description && <span className="trainer-catalog-cohort__description">{cohort.description}</span>}
                    <span className="trainer-cohort-tags">
                      <Badge>{cohort.trainingMode === 'OFFLINE' ? 'Classroom' : 'Online'}</Badge>
                      <Badge tone={statusTone(cohort.status)}>{label(cohort.status)}</Badge>
                    </span>
                    {(cohort.startDate || cohort.location) && (
                      <span>{[cohort.startDate && formatDate(cohort.startDate), cohort.location?.name].filter(Boolean).join(' · ')}</span>
                    )}
                  </Link>
                  <div className="trainer-cohort-actions">
                    <Button size="small" variant="lite" disabled={saving !== null || cohort.status === 'ARCHIVED'}
                      onClick={() => openForm(cohort)}><Pencil size={14} /> Edit</Button>
                    {cohort.status === 'DRAFT' && <Button size="small" variant="lite" disabled={saving !== null}
                      onClick={() => void updateCohort(cohort, 'PUBLISHED')}>Publish</Button>}
                    {cohort.status === 'PUBLISHED' && <Button size="small" variant="lite" disabled={saving !== null}
                      onClick={() => void updateCohort(cohort, 'DRAFT')}>Unpublish</Button>}
                    <Button size="small" variant="lite" disabled={saving !== null}
                      onClick={() => void updateCohort(cohort, cohort.status === 'ARCHIVED' ? 'DRAFT' : 'ARCHIVED')}>
                      {cohort.status === 'ARCHIVED' ? 'Restore' : 'Archive'}
                    </Button>
                    <Button size="small" variant="lite" disabled={saving !== null}
                      onClick={() => void updateCohort(cohort)}><Trash2 size={14} /> Delete</Button>
                  </div>
                </CardBody>
              </Card>
            ))}
          </div>
        </>
      ) : !error && (
        <Card><CardBody>
          <div className="trainer-catalog-empty">
            <p role="status">{hasFilters ? 'No cohorts match your filters.' : 'You haven’t created any cohorts yet.'}</p>
            {hasFilters && <Button variant="lite" size="small" onClick={() => {
              setSearch('')
              setMode('')
              setStatus('')
            }}>Clear filters</Button>}
          </div>
        </CardBody></Card>
      )}
    </div>
  )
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
