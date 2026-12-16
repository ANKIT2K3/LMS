import { useEffect, useId, useState } from 'react'

import { api } from '@/services/api'
import type { Location } from './CohortForm'

type Props = {
  value: string
  onChange: (value: string) => void
  defaultLabel: string
  savedLocation?: Location | null
}

export function SessionLocationSelect({ value, onChange, defaultLabel, savedLocation }: Props) {
  const id = useId()
  const [locations, setLocations] = useState<Location[]>([])
  const [loading, setLoading] = useState(true)
  const [loadFailed, setLoadFailed] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    void api.get<Location[]>('/trainer/locations', { signal: controller.signal })
      .then(({ data }) => {
        if (!controller.signal.aborted) setLocations(data)
      })
      .catch(() => {
        if (!controller.signal.aborted) setLoadFailed(true)
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })
    return () => controller.abort()
  }, [])

  const currentLocation = savedLocation && String(savedLocation.id) === value ? savedLocation : null
  const missingCurrent = currentLocation && !locations.some((location) => location.id === currentLocation.id)

  return (
    <label htmlFor={id}>
      <span id={id + '-label'}>Location</span>
      <select id={id} aria-labelledby={id + '-label'} aria-describedby={id + '-status'}
        value={value} disabled={loading} onChange={(event) => onChange(event.target.value)}>
        <option value="">{defaultLabel}</option>
        {missingCurrent && <option value={currentLocation.id}>{currentLocation.name}</option>}
        {locations.map((location) => (
          <option key={location.id} value={location.id}>
            {[location.name, location.city].filter(Boolean).join(' — ')}
          </option>
        ))}
      </select>
      <small id={id + '-status'} role="status">
        {loading ? 'Loading saved locations…' : loadFailed ? 'Saved locations could not be loaded.' :
          locations.length === 0 ? 'There are no active locations.' :
          missingCurrent ? 'The saved location is inactive. Choose an active location or use the default option.' : ''}
      </small>
    </label>
  )
}
