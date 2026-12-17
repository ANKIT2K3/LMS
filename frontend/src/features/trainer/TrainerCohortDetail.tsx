import { useCallback, useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, ExternalLink, FileText, Pencil, Trash2 } from 'lucide-react'
import { paths } from '@/app/paths'
import { Badge, Button, ButtonLink, Card, CardBody, CardHeader } from '@/components/ui'
import { api } from '@/services/api'
import { AssignLearners } from './AssignLearners'
import { CohortForm, statusTone } from './CohortForm'
import type { Cohort, CohortStatus, Location } from './CohortForm'
import { COHORTS, PROGRESS_VALUES, apiMessage, formatDate, formatDateTime, label } from './trainer-utils'
import type { ProgressStatus, Session } from './trainer-utils'
import './trainer-extras.css'

type Content = { id: number; courseId: number; title: string; contentUrl: string; durationMinutes?: number | null; sequenceNo: number }

/**
 * Details of one cohort, on its own page: /trainer/cohorts/:cohortId
 *   GET    /trainer/courses/{id}                       the cohort
 *   GET    /trainer/courses/{id}/sessions              its sessions
 *   GET    /trainer/courses/{id}/contents              recorded lessons (online cohorts)
 *   PATCH  /trainer/courses/{id}/status | /progress    publish, archive, progress
 *   DELETE /trainer/courses/{id}                       only while the cohort is empty
 */
export function TrainerCohortDetailPage() {
  const { cohortId } = useParams()
  const navigate = useNavigate()
  const listPath = `${paths.trainer}/cohorts`

  const [cohort, setCohort] = useState<Cohort | null>(null)
  const [locations, setLocations] = useState<Location[]>([])
  const [sessions, setSessions] = useState<Session[]>([])
  const [contents, setContents] = useState<Content[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [editing, setEditing] = useState(false)

  // learning content form
  const [contentTitle, setContentTitle] = useState('')
  const [contentUrl, setContentUrl] = useState('')
  const [contentDuration, setContentDuration] = useState('')
  const [editContent, setEditContent] = useState<number | null>(null)

  const load = useCallback(async () => {
    setLoading(true); setError('')
    try {
      const { data } = await api.get<Cohort>(`${COHORTS}/${cohortId}`)
      setCohort(data)
      const requests: Promise<unknown>[] = [
        api.get<Session[]>(`${COHORTS}/${cohortId}/sessions`).then(({ data: rows }) => setSessions(Array.isArray(rows) ? rows : [])),
      ]
      if (data.trainingMode === 'ONLINE') {
        requests.push(api.get<Content[]>(`${COHORTS}/${cohortId}/contents`).then(({ data: rows }) => setContents(Array.isArray(rows) ? rows : [])))
      } else {
        setContents([])
      }
      await Promise.all(requests)
    } catch (e) {
      setCohort(null); setError(apiMessage(e))
    } finally {
      setLoading(false)
    }
  }, [cohortId])

  useEffect(() => { void load() }, [load])
  useEffect(() => {
    api.get<Location[]>('/trainer/locations').then(({ data }) => setLocations(Array.isArray(data) ? data : [])).catch(() => setLocations([]))
  }, [])

  const changeStatus = async (status: CohortStatus) => {
    if (!cohort) return
    if (status === 'ARCHIVED' && !window.confirm(`Archive cohort “${cohort.title}”? It will disappear from the catalogue and become read-only.`)) return
    setError('')
    try { await api.patch(`${COHORTS}/${cohort.id}/status`, { status }); await load() } catch (e) { setError(apiMessage(e)) }
  }

  const changeProgress = async (status: ProgressStatus) => {
    if (!cohort) return
    setError('')
    try { await api.patch(`${COHORTS}/${cohort.id}/progress`, { status }); await load() } catch (e) { setError(apiMessage(e)) }
  }

  const remove = async () => {
    if (!cohort) return
    if (!window.confirm(`Delete cohort “${cohort.title}”? Cohorts with sessions, content or learners must be archived instead.`)) return
    setError('')
    try { await api.delete(`${COHORTS}/${cohort.id}`); navigate(listPath, { replace: true }) } catch (e) { setError(apiMessage(e)) }
  }

  const resetContentForm = () => { setContentTitle(''); setContentUrl(''); setContentDuration(''); setEditContent(null) }
  const saveContent = async (event: FormEvent) => {
    event.preventDefault()
    if (!cohort) return
    setError('')
    const body = { title: contentTitle.trim(), contentUrl: contentUrl.trim(), durationMinutes: contentDuration ? Number(contentDuration) : null }
    try {
      if (editContent) await api.put(`${COHORTS}/${cohort.id}/contents/${editContent}`, body)
      else await api.post(`${COHORTS}/${cohort.id}/contents`, body)
      resetContentForm()
      await load()
    } catch (e) {
      setError(apiMessage(e))
    }
  }
  const deleteContent = async (id: number) => {
    if (!cohort || !window.confirm('Delete this cohort content?')) return
    try { await api.delete(`${COHORTS}/${cohort.id}/contents/${id}`); await load() } catch (e) { setError(apiMessage(e)) }
  }

  const archived = cohort?.status === 'ARCHIVED'

  return <div className="workspace-stack trainer-page">
    <header className="workspace-intro">
      <Link to={listPath} className="trainer-workflow-back"><ArrowLeft size={15} /> Back to cohorts</Link>
      <h1>{cohort?.title ?? (loading ? 'Loading cohort…' : 'Cohort details')}</h1>
      <p>Cohort details, learning content, sessions and learners.</p>
    </header>

    {error && <p className="trainer-workflow-message trainer-workflow-message--error" role="alert">{error}</p>}

    {!cohort ? (
      <Card><CardBody>
        {loading ? <p>Loading cohort…</p> : <p>This cohort could not be loaded. It may have been deleted or may belong to another trainer. <Link to={listPath}>Return to My cohorts</Link>.</p>}
      </CardBody></Card>
    ) : <>
      {editing && <CohortForm key={cohort.id} cohort={cohort} locations={locations} onCancel={() => setEditing(false)} onSaved={() => { setEditing(false); void load() }} />}

      <Card>
        <CardHeader title="Cohort details"
          action={<span className="trainer-cohort-tags"><Badge>{cohort.trainingMode}</Badge><Badge tone={statusTone(cohort.status)}>{cohort.status}</Badge></span>} />
        <CardBody>
          <div className="trainer-cohort-detail">
            <p>{cohort.description || 'No description provided.'}</p>
            <span><b>Mode:</b> {cohort.trainingMode}</span>
            <span><b>Status:</b> {cohort.status}</span>
            <span><b>Location:</b> {cohort.location?.name ?? '—'}</span>
            <span><b>Dates:</b> {formatDate(cohort.startDate)} to {formatDate(cohort.endDate)}</span>
            <span><b>Duration:</b> {cohort.durationHours ?? '—'} hours</span>
          </div>
          <label className="trainer-inline-select">Cohort progress
            <select value={cohort.progressStatus} disabled={archived} onChange={(e) => void changeProgress(e.target.value as ProgressStatus)}>
              {PROGRESS_VALUES.map((p) => <option key={p} value={p}>{label(p)}</option>)}
            </select>
          </label>
          <div className="trainer-cohort-actions">
            <Button variant="lite" onClick={() => setEditing((v) => !v)} disabled={archived}><Pencil size={14} /> {editing ? 'Close editor' : 'Edit'}</Button>
            {cohort.status === 'DRAFT' && <Button variant="lite" onClick={() => void changeStatus('PUBLISHED')}>Publish</Button>}
            {cohort.status === 'PUBLISHED' && <Button variant="lite" onClick={() => void changeStatus('DRAFT')}>Unpublish</Button>}
            {cohort.status !== 'ARCHIVED' && <Button variant="lite" onClick={() => void changeStatus('ARCHIVED')}>Archive</Button>}
            {cohort.status === 'ARCHIVED' && <Button variant="lite" onClick={() => void changeStatus('DRAFT')}>Restore</Button>}
            <Button variant="lite" onClick={() => void remove()}><Trash2 size={14} /> Delete</Button>
          </div>
        </CardBody>
      </Card>

      <Card>
        <CardHeader title="Sessions" action={cohort.status !== "ARCHIVED" && (
          <ButtonLink variant="lite" to={paths.trainer + "/sessions?create=1&cohort=" + cohort.id}>Schedule session</ButtonLink>
        )} />
        <CardBody>
          <div className="trainer-cohort-sessions">
            {sessions.length === 0 ? <p>No sessions scheduled yet.</p>
              : sessions.map((s) => <Link key={s.id} to={`${paths.trainer}/sessions/${s.id}`}>
                <span>{s.title}<br /><small>{formatDateTime(s.startAt)} · {s.trainingMode}</small></span>
                <Badge tone={s.status === 'COMPLETED' ? 'success' : 'neutral'}>{s.status}</Badge>
              </Link>)}
          </div>
        </CardBody>
      </Card>

      <Card>
        <CardHeader title="Learning content" description="Recorded lessons learners can open (online cohorts)." />
        <CardBody>
          {cohort.trainingMode === 'OFFLINE'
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
        </CardBody>
      </Card>

      <Card>
        <CardHeader title="Learners" description="Assign learners to this cohort and see who is enrolled." />
        <CardBody>
          <AssignLearners kind="cohort" targetId={cohort.id} capacity={cohort.capacity} canAssign={cohort.status === 'PUBLISHED'}
            blockedReason={archived ? 'Archived cohorts cannot receive new learners. Restore the cohort first.' : 'Publish this cohort to assign learners to it.'} />
        </CardBody>
      </Card>
    </>}
  </div>
}
