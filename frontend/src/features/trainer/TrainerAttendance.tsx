import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { paths } from '@/app/paths'
import { Badge, Button, Card, CardBody, CardHeader, Modal, Spinner, Table } from '@/components/ui'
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
    : <Spinner label="Getting the attendance QR code" />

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
    <Card>
      <CardHeader title="Attendance QR" description="Learners scan this code from Session check-in." />
      <CardBody className="trainer-attendance__stack">
        {code}
        {remaining > 0 && <p>Code expires in {remaining}s</p>}
        {error && <p role="status">{error}</p>}
        <div className="trainer-attendance__actions">
          <Button variant="lite" disabled={refreshing} onClick={() => setRefresh(value => value + 1)}>Refresh QR</Button>
          <Button variant="lite" disabled={!token} onClick={() => setProjecting(true)}>Enlarge QR</Button>
        </div>
        <details>
          <summary>Manual entry token</summary>
          {token && (
            <div className="trainer-attendance__actions">
              <input aria-label="Manual attendance token" readOnly value={token} onFocus={event => event.target.select()} />
              <Button variant="lite" onClick={() => void copyToken()}>Copy token</Button>
            </div>
          )}
          <p role="status">{copyStatus}</p>
        </details>
        <Modal open={projecting} onClose={() => setProjecting(false)} title={title} description="Scan to check in">
          <div className="trainer-attendance__projection">
            {code}
            {remaining > 0 && <p>Code expires in {remaining}s</p>}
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

  return (
    <div className="trainer-attendance__stack">
      <Card>
        <CardHeader
          title="Session attendance"
          action={<Badge tone={active && !error ? 'success' : 'neutral'}>{statusText[status] ?? label(status)}</Badge>}
        />
        <CardBody className="trainer-attendance__stack">
          {attendance && (
            <dl className="trainer-attendance__stats">
              <div><dt>Learners checked in</dt><dd>{attendance.presentCount}</dd></div>
              <div><dt>Credit per learner</dt><dd>{attendance.durationMinutes} min</dd></div>
              <div><dt>Learning hours credited</dt><dd>{attendance.totalHours}</dd></div>
            </dl>
          )}
          <div className="trainer-attendance__actions">
            {status === 'SCHEDULED' && <Button disabled={!canChange} onClick={() => void changeSession('start')}>Start session</Button>}
            {active && <Button disabled={!canChange} onClick={() => setConfirmEnd(true)}>End session</Button>}
            <Button variant="lite" disabled={changing} onClick={() => setRefresh(value => value + 1)}>
              Refresh attendance
            </Button>
          </div>
          {error && <p role="status">Could not refresh attendance. {error}</p>}
          {actionError && !confirmEnd && <p role="alert">{actionError}</p>}
        </CardBody>
      </Card>
      <Modal open={confirmEnd && active} onClose={() => { if (!changing) setConfirmEnd(false) }}
        title="End this session?" description="Ending the session closes check-ins and keeps the recorded attendance."
        footer={<>
          <Button variant="ghost" disabled={changing} onClick={() => setConfirmEnd(false)}>Keep open</Button>
          <Button disabled={changing} onClick={() => void changeSession('complete')}>End session</Button>
        </>}
      >
        {actionError && <p role="alert">{actionError}</p>}
      </Modal>
      {active && attendance && !error && !changing && <AttendanceQr sessionId={sessionId} title={session.title} />}
      {attendance && (
        <Card>
          <CardHeader title={active ? 'Live check-ins' : 'Attendance records'}
            description={updatedAt ? `Last updated ${formatDateTime(updatedAt)}` : undefined} />
          <CardBody>
            {attendance.records.length === 0 ? <p>No check-ins recorded.</p> : (
              <Table caption="Session check-ins">
                <thead><tr>
                  <th scope="col">Learner</th><th scope="col">Employee code</th>
                  <th scope="col">Check-in time</th><th scope="col">Status</th><th scope="col">Learning credit</th>
                </tr></thead>
                <tbody>
                  {attendance.records.map(record => (
                    <tr key={record.learnerId}>
                      <td>{record.learnerName}</td><td>{record.employeeCode ?? '—'}</td>
                      <td>{formatDateTime(record.markedAt)}</td>
                      <td>{record.attendanceStatus === 'PRESENT' ? 'Present' : label(record.attendanceStatus)}</td>
                      <td>{record.creditedMinutes} min</td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            )}
          </CardBody>
        </Card>
      )}
    </div>
  )
}

export function TrainerAttendancePage() {
  const [sessions, setSessions] = useState<Session[] | null>(null)
  const [error, setError] = useState('')
  const [refresh, setRefresh] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    setError('')
    void api.get<Session[]>('/trainer/sessions', { signal: controller.signal })
      .then(({ data }) => {
        if (!controller.signal.aborted) setSessions(data)
      })
      .catch(cause => {
        if (!controller.signal.aborted) setError(attendanceError(cause))
      })
    return () => controller.abort()
  }, [refresh])

  const ordered = sessions && [
    ...sessions.filter(session => session.status === 'ONGOING'),
    ...sessions.filter(session => session.status === 'SCHEDULED'),
    ...sessions.filter(session => session.status === 'COMPLETED' || session.status === 'CANCELLED').reverse(),
  ]

  return (
    <div className="workspace-stack">
      <header className="workspace-intro"><h1>Attendance</h1></header>
      <Card><CardBody className="trainer-attendance__stack">
        {error && <div role="status"><p>{error}</p><Button variant="lite" onClick={() => setRefresh(value => value + 1)}>Retry</Button></div>}
        {!ordered && !error && <Spinner label="Loading sessions" />}
        {ordered?.length === 0 && <p>No assigned sessions. <Link to={paths.trainer + '/sessions'}>Manage your sessions</Link></p>}
        {!!ordered?.length && (
          <Table caption="Attendance by session">
            <thead><tr><th scope="col">Session</th><th scope="col">Scheduled start</th><th scope="col">Status</th></tr></thead>
            <tbody>
              {ordered.map(session => (
                <tr key={session.id}>
                  <td><Link to={`${paths.trainer}/sessions/${session.id}/check-in`}>{session.title}</Link></td>
                  <td>{formatDateTime(session.startAt)}</td>
                  <td><Badge tone={session.status === 'ONGOING' ? 'success' : 'neutral'}>{statusText[session.status]}</Badge></td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </CardBody></Card>
    </div>
  )
}
