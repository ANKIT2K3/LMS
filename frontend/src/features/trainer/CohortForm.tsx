import { useState } from 'react'
import type { FormEvent } from 'react'
import { Button, Card, CardBody, CardHeader } from '@/components/ui'
import { api } from '@/services/api'
import { COHORTS, apiMessage } from './trainer-utils'
import type { ProgressStatus } from './trainer-utils'

export type CohortStatus = 'DRAFT' | 'PUBLISHED' | 'ARCHIVED'

export type Cohort = {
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
  capacity: number | null
}

export type Location = { id: number; name: string; address?: string; city?: string }

export const statusTone = (status: string) => (status === 'PUBLISHED' ? 'success' : status === 'ARCHIVED' ? 'warning' : 'neutral')

type Props = {
  /** Omit to create a new cohort; pass a cohort to edit it. */
  cohort?: Cohort | null
  locations: Location[]
  onSaved: () => void
  onCancel: () => void
}

/**
 * Create or edit a cohort.
 *   POST ${COHORTS}        (new, optional initial status)
 *   PUT  ${COHORTS}/{id}   (edit)
 * Mount it with a `key` so it starts from fresh values each time it is shown.
 */
export function CohortForm({ cohort, locations, onSaved, onCancel }: Props) {
  const [title, setTitle] = useState(cohort?.title ?? '')
  const [description, setDescription] = useState(cohort?.description ?? '')
  const [mode, setMode] = useState<'ONLINE' | 'OFFLINE'>(cohort?.trainingMode ?? 'ONLINE')
  const [locationId, setLocationId] = useState(cohort?.location?.id ? String(cohort.location.id) : '')
  const [startDate, setStartDate] = useState(cohort?.startDate ?? '')
  const [endDate, setEndDate] = useState(cohort?.endDate ?? '')
  const [duration, setDuration] = useState(cohort?.durationHours != null ? String(cohort.durationHours) : '')
  const [capacity, setCapacity] = useState(cohort?.capacity == null ? '' : String(cohort.capacity))
  const [initialStatus, setInitialStatus] = useState<'DRAFT' | 'PUBLISHED'>('DRAFT')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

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
      capacity: capacity ? Number(capacity) : null,
    }
    setSaving(true)
    try {
      if (cohort) await api.put(`${COHORTS}/${cohort.id}`, payload)
      else await api.post(COHORTS, { ...payload, status: initialStatus })
      onSaved()
    } catch (e) {
      setError(apiMessage(e))
    } finally {
      setSaving(false)
    }
  }

  return <Card>
    <CardHeader title={cohort ? 'Update cohort' : 'Create cohort'} action={<Button variant="lite" onClick={onCancel}>Close</Button>} />
    <CardBody>
      {error && <p className="trainer-workflow-message trainer-workflow-message--error" role="alert">{error}</p>}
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
        <label>Cohort capacity
          <input type="number" min="1" max="2147483647" step="1" value={capacity}
            onChange={(e) => setCapacity(e.target.value)} aria-describedby="cohort-capacity-hint" />
          <small id="cohort-capacity-hint">Applies to every session in this cohort. Leave blank for unlimited seats.</small>
        </label>
        {!cohort && <label>Initial status
          <select value={initialStatus} onChange={(e) => setInitialStatus(e.target.value as 'DRAFT' | 'PUBLISHED')}>
            <option value="DRAFT">Draft (only you can see it)</option>
            <option value="PUBLISHED">Published (learners can be assigned)</option>
          </select>
        </label>}
        <div className="trainer-cohort-form__actions">
          <Button type="button" variant="lite" onClick={onCancel}>Cancel</Button>
          <Button type="submit" disabled={saving}>{saving ? 'Saving…' : cohort ? 'Save changes' : 'Create cohort'}</Button>
        </div>
      </form>
    </CardBody>
  </Card>
}
