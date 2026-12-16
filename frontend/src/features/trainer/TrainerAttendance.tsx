import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { CalendarDays, ChevronRight, Clock3, Copy, History, Maximize2, Radio, RefreshCw, Search } from 'lucide-react'
import { paths } from '@/app/paths'
import { Badge, Button, Card, CardBody, CardHeader, Input, Modal, Spinner } from '@/components/ui'
import { api } from '@/services/api'
import { attendanceError, fetchAttendanceQr, fetchSessionAttendance } from '@/services/attendanceService'
import type { AttendanceQrView, TrainerSessionAttendance } from '@/services/attendanceService'
import { formatDateTime, label } from './trainer-utils'
import type { Session } from './trainer-utils'
import './trainer-attendance.css'

const POLL_INTERVAL = 4_000
const statusText: Record<string, string> = {
  SCHEDULED: 'Scheduled',
  ONGOING: 'Live',
  COMPLETED: 'Completed',
  CANCELLED: 'Cancelled',
}

function AttendanceQr({ sessionId, title }: { sessionId: number; title: string }) {
  const [qr, setQr] = useState<(AttendanceQrView & { deadline: number }) | null>(null)
  const [now, setNow] = useState(performance.now())
  const [error, setError] = useState('')
  const [refreshing, setRefreshing] = useState(true)
  const [refresh, setRefresh] = useState(0)
  const [projecting, setProjecting] = useState(false)
  const [copyStatus, setCopyStatus] = useState('')

  useEffect(() => {
    const controller = new AbortController()
    const countdown = window.setInterval(() => setNow(performance.now()), 1000)
    let timer: number

    async function rotate() {
      const requestedAt = performance.now()
      let nextRefresh = 5_000
      setRefreshing(true)
      try {
        const result = await fetchAttendanceQr(sessionId, controller.signal)
        if (controller.signal.aborted) return
        const receivedAt = performance.now()
        const deadline = requestedAt + Date.parse(result.expiresAt) - Date.parse(result.serverTime)
        setQr(deadline > receivedAt ? { ...result, deadline } : null)
        setNow(receivedAt)
        setError('')
        setCopyStatus('')
        nextRefresh = Math.max(1_000, deadline - receivedAt - 5_000)
      } catch (cause) {
        if (controller.signal.aborted) return
        setError(attendanceError(cause))
      }
      setRefreshing(false)
      timer = window.setTimeout(() => void rotate(), nextRefresh)
    }

    void rotate()
    return () => {
      controller.abort()
      window.clearInterval(countdown)
      window.clearTimeout(timer)
    }
  }, [sessionId, refresh])

  const remaining = qr ? Math.max(0, Math.ceil((qr.deadline - now) / 1000)) : 0
  const token = remaining > 0 ? qr?.token : undefined
  const code = remaining > 0 && qr
    ? <img className="trainer-attendance__code" src={qr.qrImageDataUrl} alt="QR code for session attendance" />
    : error ? <p>QR code unavailable.</p> : <Spinner label="Getting the attendance QR code" />

  async function copyToken() {
    if (!qr || qr.deadline <= performance.now()) return
    try {
      await navigator.clipboard.writeText(qr.token)
      setCopyStatus('Token copied')
    } catch {
      setCopyStatus('Select and copy the token below.')
    }
  }


  return (
    <Card className="trainer-attendance__qr">
      <CardHeader title="Scan to check in" description="Learners can scan from Session check-in." />
      <CardBody className="trainer-attendance__stack">
        <div className="trainer-attendance__qr-frame">
          {code}
          {remaining > 0 && <span className="trainer-attendance__expiry">Refreshes automatically · {remaining}s</span>}
        </div>
        {error && <p className="trainer-attendance__error" role="status">{error}</p>}
        <div className="trainer-attendance__actions trainer-attendance__qr-actions">
          <Button disabled={!token} onClick={() => setProjecting(true)}><Maximize2 size={16} aria-hidden="true" /> Enlarge QR</Button>
          <Button variant="lite" disabled={refreshing} onClick={() => setRefresh((value) => value + 1)}>
            <RefreshCw size={16} aria-hidden="true" /> Refresh QR
          </Button>
        </div>
        <details className="trainer-attendance__manual">
          <summary>Manual check-in code</summary>
          {token ? (
            <div className="trainer-attendance__actions">
              <input aria-label="Manual attendance token" readOnly value={token} onFocus={(event) => event.target.select()} />
              <Button variant="lite" size="small" onClick={() => void copyToken()}><Copy size={15} aria-hidden="true" /> Copy token</Button>
            </div>
          ) : <p>Waiting for a valid code.</p>}
          {copyStatus && <p role="status">{copyStatus}</p>}
        </details>
        <Modal open={projecting} onClose={() => setProjecting(false)} title="Check-in QR" description={title} centerTitle>
          <div className="trainer-attendance__projection">
            {code}
            {remaining > 0 && <p className="trainer-attendance__expiry">Refreshes automatically · {remaining}s</p>}
            {error && <p role="status">{error}</p>}
          </div>
        </Modal>
      </CardBody>
    </Card>
  )
}
export function TrainerAttendancePanel({ session }: { session: Session }) {
  const [attendance, setAttendance] = useState<TrainerSessionAttendance | null>(null)
  const [updatedAt, setUpdatedAt] = useState('')
  const [error, setError] = useState('')
  const [actionError, setActionError] = useState('')
  const [refresh, setRefresh] = useState(0)
  const [changing, setChanging] = useState(false)
  const [confirmEnd, setConfirmEnd] = useState(false)
  const sessionId = session.id

  useEffect(() => {
    if (changing) return
    const controller = new AbortController()
    let timer: number

    async function poll() {
      try {
        const data = await fetchSessionAttendance(sessionId, controller.signal)
        if (controller.signal.aborted) return
        setAttendance(data)
        setUpdatedAt(new Date().toISOString())
        setError('')
        if (data.status === 'ONGOING') timer = window.setTimeout(() => void poll(), POLL_INTERVAL)
      } catch (cause) {
        if (controller.signal.aborted) return
        setError(attendanceError(cause))
        timer = window.setTimeout(() => void poll(), POLL_INTERVAL)
      }
    }

    void poll()
    return () => {
      controller.abort()
      window.clearTimeout(timer)
    }
  }, [sessionId, changing, refresh])

  async function changeSession(action: 'start' | 'complete') {
    setChanging(true)
    setActionError('')
    try {
      const { data } = await api.post<{ status: TrainerSessionAttendance['status'] }>(`/trainer/sessions/${sessionId}/${action}`)
      setAttendance(previous => previous && { ...previous, status: data.status })
      setConfirmEnd(false)
    } catch (cause) {
      setActionError(attendanceError(cause))
    } finally {
      setChanging(false)
    }
  }

  if (!attendance && !error) return <Spinner label="Loading session attendance" />
  const status = attendance?.status ?? session.status
  const active = status === 'ONGOING'
  const canChange = !!attendance && !changing && !error
  const showQr = active && attendance !== null && !error && !changing

  return (
    <div className="trainer-attendance__stack">
      <div className={showQr ? 'trainer-attendance__live-grid' : undefined}>
        {showQr && <AttendanceQr sessionId={sessionId} title={session.title} />}
        <Card>
          <CardHeader
            title="Check-in controls"
            action={<Badge tone={error ? 'neutral' : attendanceStatusTone(status)}>{statusText[status] ?? label(status)}</Badge>}
          />
          <CardBody className="trainer-attendance__stack">
            {attendance && (
              <dl className="trainer-attendance__stats">
                <div><dt>Learners checked in</dt><dd>{attendance.presentCount}</dd></div>
                <div><dt>Credit per learner</dt><dd>{attendance.durationMinutes} min</dd></div>
                <div><dt>Total hours credited</dt><dd>{attendance.totalHours}</dd></div>
              </dl>
            )}
            <div className="trainer-attendance__actions">
              {status === 'SCHEDULED' && <Button disabled={!canChange} onClick={() => void changeSession('start')}>Start session</Button>}
              {active && <Button variant="lite" disabled={!canChange} onClick={() => setConfirmEnd(true)}>End session</Button>}
              <Button variant="lite" disabled={changing} onClick={() => setRefresh(value => value + 1)}>
                <RefreshCw size={16} aria-hidden="true" /> Refresh attendance
              </Button>
            </div>
            {error && <p className="trainer-attendance__error" role="status">Could not refresh attendance. {error}</p>}
            {actionError && !confirmEnd && <p role="alert">{actionError}</p>}
          </CardBody>
        </Card>
      </div>
      <Modal open={confirmEnd && active} onClose={() => { if (!changing) setConfirmEnd(false) }}
        title="End this session?" description="Ending the session closes check-ins and keeps the recorded attendance."
        footer={<>
          <Button variant="ghost" disabled={changing} onClick={() => setConfirmEnd(false)}>Keep open</Button>
          <Button disabled={changing} onClick={() => void changeSession('complete')}>End session</Button>
        </>}
      >
        {actionError && <p role="alert">{actionError}</p>}
      </Modal>
      {attendance && (
        <Card>
          <CardHeader title={active ? 'Live check-ins' : 'Attendance records'}
            description={updatedAt ? `Last updated ${formatDateTime(updatedAt)}` : undefined} />
          <CardBody>
            {attendance.records.length === 0 ? <p className="trainer-attendance__empty">No check-ins recorded.</p> : (
              <ul className="trainer-attendance__records" aria-label="Session check-ins">
                {attendance.records.map((record) => (
                  <li key={record.learnerId} className="trainer-attendance__record">
                    <div className="trainer-attendance__record-name">
                      <strong>{record.learnerName}</strong>
                      {record.employeeCode && <span>Employee code {record.employeeCode}</span>}
                    </div>
                    <dl className="trainer-attendance__record-details">
                      <div>
                        <dt>Checked in</dt>
                        <dd><time dateTime={record.markedAt}>{formatDateTime(record.markedAt)}</time></dd>
                      </div>
                      <div><dt>Learning credit</dt><dd>{record.creditedMinutes} min</dd></div>
                    </dl>
                    <Badge tone={record.attendanceStatus === 'PRESENT' ? 'success' : 'neutral'}>
                      {record.attendanceStatus === 'PRESENT' ? 'Present' : label(record.attendanceStatus)}
                    </Badge>
                  </li>
                ))}
              </ul>
            )}
          </CardBody>
        </Card>
      )}
    </div>
  )
}

const attendanceFilters = [
  { id: 'all', label: 'All sessions', Icon: CalendarDays },
  { id: 'live', label: 'Live', Icon: Radio },
  { id: 'scheduled', label: 'Scheduled', Icon: Clock3 },
  { id: 'past', label: 'Past', Icon: History },
] as const

type AttendanceFilter = typeof attendanceFilters[number]['id']

function attendanceStatusTone(status: string) {
  if (status === 'ONGOING') return 'success'
  if (status === 'COMPLETED') return 'complete'
  if (status === 'CANCELLED') return 'danger'
  return 'neutral'
}

export function TrainerAttendancePage() {
  const [sessions, setSessions] = useState<Session[] | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [refresh, setRefresh] = useState(0)
  const [filter, setFilter] = useState<AttendanceFilter>('all')
  const [search, setSearch] = useState('')

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    setError('')
    void api.get<Session[]>('/trainer/sessions', { params: { scope: 'ALL' }, signal: controller.signal })
      .then(({ data }) => {
        if (!controller.signal.aborted) setSessions(data)
      })
      .catch((cause) => {
        if (!controller.signal.aborted) setError(attendanceError(cause))
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })
    return () => controller.abort()
  }, [refresh])

  const live = sessions?.filter((session) => session.status === 'ONGOING') ?? []
  const scheduled = sessions?.filter((session) => session.status === 'SCHEDULED') ?? []
  const past = sessions?.filter((session) => session.status === 'COMPLETED' || session.status === 'CANCELLED').reverse() ?? []
  const groups = { all: [...live, ...scheduled, ...past], live, scheduled, past }
  const query = search.trim().toLowerCase()
  const visible = groups[filter].filter((session) =>
    [session.title, session.courseTitle, session.venue].some((value) => value?.toLowerCase().includes(query)),
  )

  return (
    <div className="workspace-stack trainer-attendance">
      <header className="workspace-intro trainer-attendance__page-header">
        <div>
          <h1>Attendance</h1>
          <p>Open live check-in or review attendance from a past session.</p>
        </div>
        <Button variant="lite" disabled={loading} onClick={() => setRefresh((value) => value + 1)}>
          <RefreshCw size={16} aria-hidden="true" /> Refresh sessions
        </Button>
      </header>

      <div className="trainer-attendance__filters" role="group" aria-label="Attendance views">
        {attendanceFilters.map(({ id, label: viewLabel, Icon }) => (
          <button className="trainer-attendance__filter" key={id} type="button"
            aria-pressed={filter === id} onClick={() => setFilter(id)}>
            <Icon size={18} aria-hidden="true" />
            <span>{viewLabel}</span>
            <strong>{sessions ? groups[id].length : '—'}</strong>
          </button>
        ))}
      </div>

      <Card>
        <CardBody className="trainer-attendance__stack">
          <Input type="search" label="Find a session" leading={<Search size={16} />}
            placeholder="Session, cohort or venue" value={search} onChange={(event) => setSearch(event.target.value)} />
          {error && (
            <div className="trainer-dashboard__error" role="alert">
              <span>{error}</span>
              <Button variant="lite" size="small" onClick={() => setRefresh((value) => value + 1)}>Retry</Button>
            </div>
          )}
          {loading && !sessions && <Spinner label="Loading sessions" />}
          {sessions && (
            visible.length > 0 ? (
              <>
                <p className="trainer-attendance__result-count" role="status">
                  {visible.length} {visible.length === 1 ? 'session' : 'sessions'}
                </p>
                <ul className="trainer-attendance__list">
                  {visible.map((session) => (
                    <li key={session.id}>
                      <Link className="trainer-attendance__session" data-live={session.status === 'ONGOING' || undefined}
                        to={paths.trainer + '/sessions/' + session.id + '/check-in'}>
                        <span className="trainer-attendance__session-icon" aria-hidden="true">
                          {session.status === 'ONGOING' ? <Radio size={20} /> : <CalendarDays size={20} />}
                        </span>
                        <span className="trainer-attendance__session-main">
                          <strong>{session.title}</strong>
                          <span>{session.courseTitle ?? 'Standalone event'} · {formatDateTime(session.startAt)}</span>
                        </span>
                        <Badge className="trainer-attendance__session-status" tone={attendanceStatusTone(session.status)}>
                          {statusText[session.status] ?? label(session.status)}
                        </Badge>
                        <span className="trainer-attendance__session-action">
                          {session.status === 'ONGOING' ? 'Open check-in' : session.status === 'SCHEDULED' ? 'Set up check-in' : 'View records'}
                          <ChevronRight size={16} aria-hidden="true" />
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <div className="trainer-attendance__empty">
                <p role="status">{query ? 'No sessions match your search.' : filter === 'all' ? 'No sessions have been scheduled.' : 'No sessions in this view.'}</p>
                {query ? <Button variant="lite" size="small" onClick={() => setSearch('')}>Clear search</Button>
                  : filter !== 'all' && <Button variant="lite" size="small" onClick={() => setFilter('all')}>Show all sessions</Button>}
              </div>
            )
          )}
        </CardBody>
      </Card>
    </div>
  )
}
