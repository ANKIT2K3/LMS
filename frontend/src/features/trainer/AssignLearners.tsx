import { useCallback, useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { Search, Trash2, UserPlus } from 'lucide-react'
import { Badge, Button } from '@/components/ui'
import { api } from '@/services/api'
import { apiMessage, formatDate, label } from './trainer-utils'
import type { EnrollmentRow } from './trainer-utils'
import './trainer-extras.css'

type Learner = { id: number; name: string; email: string }
type AssignResult = { assigned: EnrollmentRow[]; skipped: { learnerId: number; reason: string }[] }

type Props = {
  /** cohort = learners enrolled in a course; event = learners enrolled in a standalone session */
  kind: 'cohort' | 'event'
  targetId: number
  /** false when the backend would refuse (cohort not published, event not scheduled) */
  canAssign: boolean
  blockedReason?: string
  capacity?: number | null
}

/**
 * Roster + "assign learners" panel.
 *   GET    /trainer/courses/{id}/enrollments   or  /trainer/events/{id}/enrollments
 *   GET    /trainer/learners?search=
 *   POST   /trainer/courses/{id}/enrollments   or  /trainer/events/{id}/enrollments   { learnerIds }
 *   DELETE /trainer/enrollments/{enrollmentId}   (only while NOT_STARTED)
 */
export function AssignLearners({ kind, targetId, canAssign, blockedReason, capacity }: Props) {
  const base = kind === 'cohort' ? `/trainer/courses/${targetId}` : `/trainer/events/${targetId}`
  const [roster, setRoster] = useState<EnrollmentRow[]>([])
  const [candidates, setCandidates] = useState<Learner[]>([])
  const [picked, setPicked] = useState<Set<number>>(new Set())
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const loadRoster = useCallback(async () => {
    setLoading(true)
    try {
      const { data } = await api.get<EnrollmentRow[]>(`${base}/enrollments`)
      setRoster(Array.isArray(data) ? data : [])
    } catch (e) {
      setError(apiMessage(e))
    } finally {
      setLoading(false)
    }
  }, [base])

  const findLearners = useCallback(async (text: string) => {
    try {
      const { data } = await api.get<Learner[]>('/trainer/learners', { params: text.trim() ? { search: text.trim() } : {} })
      setCandidates(Array.isArray(data) ? data : [])
    } catch (e) {
      setError(apiMessage(e))
    }
  }, [])

  useEffect(() => {
    setError(''); setNotice(''); setPicked(new Set())
    void loadRoster()
    if (canAssign) void findLearners('')
  }, [loadRoster, findLearners, canAssign])

  const remainingSeats = capacity == null ? null : Math.max(0, capacity - roster.length)
  const full = remainingSeats === 0
  useEffect(() => {
    if (kind !== 'cohort') return
    const refresh = () => void loadRoster()
    window.addEventListener('focus', refresh)
    return () => window.removeEventListener('focus', refresh)
  }, [kind, loadRoster])
  const enrolledIds = useMemo(() => new Set(roster.map((r) => r.learnerId)), [roster])
  const available = candidates.filter((c) => !enrolledIds.has(c.id))

  const toggle = (id: number) => setPicked((old) => {
    const next = new Set(old)
    if (next.has(id)) next.delete(id); else next.add(id)
    return next
  })

  const onSearch = (event: FormEvent) => { event.preventDefault(); void findLearners(search) }

  const assign = async () => {
    if (picked.size === 0 || full) return
    setBusy(true); setError(''); setNotice('')
    try {
      const { data } = await api.post<AssignResult>(`${base}/enrollments`, { learnerIds: [...picked] })
      const names = new Map(candidates.map((c) => [c.id, c.name]))
      const skipped = (data.skipped ?? []).map((s) => `${names.get(s.learnerId) ?? `Learner ${s.learnerId}`}: ${s.reason}`)
      setNotice(`Assigned ${data.assigned?.length ?? 0} learner(s).${skipped.length ? ` Skipped — ${skipped.join('; ')}.` : ''}`)
      setPicked(new Set())
      await loadRoster()
    } catch (e) {
      setError(apiMessage(e))
    } finally {
      setBusy(false)
    }
  }

  const remove = async (row: EnrollmentRow) => {
    if (!window.confirm(`Remove ${row.learnerName} from this ${kind}?`)) return
    setError(''); setNotice('')
    try {
      await api.delete(`/trainer/enrollments/${row.enrollmentId}`)
      setNotice(`${row.learnerName} was removed.`)
      await loadRoster()
    } catch (e) {
      setError(apiMessage(e))
    }
  }

  return (
    <div className="trainer-assign">
      {error && <p className="trainer-assign__err" role="alert">{error}</p>}
      {notice && <p className="trainer-assign__ok" role="status">{notice}</p>}

      {canAssign && !full ? (
        <div className="trainer-assign__box">
          <form className="trainer-assign__search" onSubmit={onSearch}>
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search learners by name or email" aria-label="Search learners" />
            <Button type="submit" variant="lite"><Search size={14} /> Search</Button>
          </form>
          <div className="trainer-assign__pick" role="group" aria-label="Learners available to assign">
            {available.length === 0 && <p className="trainer-assign__note">No more learners match your search.</p>}
            {available.map((learner) => (
              <label className="trainer-assign__option" key={learner.id}>
                <input type="checkbox" checked={picked.has(learner.id)} onChange={() => toggle(learner.id)} />
                <span><strong>{learner.name}</strong><small>{learner.email}</small></span>
              </label>
            ))}
          </div>
          <div>
            <Button onClick={() => void assign()} disabled={loading || busy || picked.size === 0}>
              <UserPlus size={15} /> {busy ? 'Assigning…' : picked.size ? `Assign ${picked.size} learner${picked.size === 1 ? '' : 's'}` : 'Assign learners'}
            </Button>
          </div>
        </div>
      ) : (
        <p className="trainer-assign__note">{canAssign && full ? 'This cohort is full. Edit its capacity to add more seats.' : blockedReason ?? 'Learners cannot be assigned right now.'}</p>
      )}

      <div className="trainer-assign__roster">
        <h4>Enrolled learners ({roster.length}{capacity != null ? ` / ${capacity}` : ''})</h4>
        {!loading && kind === 'cohort' && <p className="trainer-assign__note">
          {remainingSeats === null ? 'Unlimited seats' : remainingSeats === 0 ? 'Cohort full' : `${remainingSeats} seats remaining`}
        </p>}
        {loading ? <p className="trainer-assign__note">Loading learners…</p>
          : roster.length === 0 ? <p className="trainer-assign__note">No learners are assigned yet.</p>
          : roster.map((row) => (
            <div className="trainer-assign__row" key={row.enrollmentId}>
              <div><strong>{row.learnerName}</strong><small>{row.learnerEmail} · assigned {formatDate(row.assignedAt)}</small></div>
              <Badge tone={row.progressStatus === 'COMPLETED' ? 'success' : 'neutral'}>{label(row.progressStatus)}</Badge>
              <Button variant="lite" size="small" onClick={() => void remove(row)} disabled={row.progressStatus !== 'NOT_STARTED'}
                title={row.progressStatus === 'NOT_STARTED' ? 'Remove assignment' : 'Only unstarted assignments can be removed'}>
                <Trash2 size={14} />
              </Button>
            </div>
          ))}
      </div>
    </div>
  )
}
