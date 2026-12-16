import axios from 'axios'

/**
 * Cohorts are stored in the backend "courses" table, so the REST resource is /trainer/courses.
 * Every cohort call goes through this constant so the path lives in one place.
 */
export const COHORTS = '/trainer/courses'

type ApiErrorBody = { error?: string; message?: string; detail?: string; fieldErrors?: Record<string, string> }

/** Turns any thrown value into text the trainer can read. Understands the backend error body. */
export function apiMessage(
  error: unknown,
  fallback = 'Could not reach the LMS backend. Check that the API server is running.',
): string {
  if (axios.isAxiosError(error)) {
    if (!error.response) return fallback
    const data = error.response.data as ApiErrorBody | undefined
    const firstField = data?.fieldErrors ? Object.entries(data.fieldErrors)[0] : undefined
    if (firstField) return `${firstField[0]}: ${firstField[1]}`
    if (data?.detail) return data.detail
    if (data?.error) return data.error
    if (data?.message) return data.message
    return `Request failed (HTTP ${error.response.status}).`
  }
  return error instanceof Error ? error.message : fallback
}

/** ISO instant -> value for <input type="datetime-local"> in the viewer's own time zone. */
export function toLocalInput(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`
}

export function formatDateTime(value: string): string {
  const d = new Date(value)
  return Number.isNaN(d.getTime())
    ? 'Date not available'
    : new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(d)
}

export function formatDate(value?: string | null): string {
  if (!value) return '—'
  const d = new Date(value)
  return Number.isNaN(d.getTime()) ? '—' : new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(d)
}

export type ProgressStatus = 'NOT_STARTED' | 'IN_PROGRESS' | 'COMPLETED'
export const PROGRESS_VALUES: ProgressStatus[] = ['NOT_STARTED', 'IN_PROGRESS', 'COMPLETED']
export const label = (value: string) => value.replaceAll('_', ' ')

export type Session = {
  id: number
  type?: 'COHORT_SESSION' | 'EVENT' | string
  courseId: number | null
  courseTitle: string | null
  title: string
  description?: string | null
  trainingMode: 'ONLINE' | 'OFFLINE' | string
  venue: string | null
  location?: { id: number; name: string; city?: string } | null
  meetingLink?: string | null
  startAt: string
  endAt: string
  capacity: number | null
  durationHours?: number | null
  progressStatus?: string
  status: 'SCHEDULED' | 'ONGOING' | 'COMPLETED' | 'CANCELLED' | string
  cancelReason?: string | null
}

export type EnrollmentRow = {
  enrollmentId: number
  type?: 'COHORT' | 'EVENT' | string
  courseId?: number | null
  courseTitle?: string | null
  sessionId?: number | null
  sessionTitle?: string | null
  learnerId: number
  learnerName: string
  learnerEmail: string
  progressStatus: ProgressStatus | string
  assignedAt: string
  completedAt?: string | null
}
