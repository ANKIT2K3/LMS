import { useState } from 'react'
import { paths } from '@/app/paths'
import { Badge, Button, ButtonLink, Card, CardBody, CardHeader, Modal, Table } from '@/components/ui'
import { useAuth } from '@/features/auth/AuthContext'

export function TrainerDashboard() {
  const { user } = useAuth()
  const [detailsOpen, setDetailsOpen] = useState(false)

  return (
    <div className="workspace-stack">
      <header className="workspace-intro">
        <h1>Welcome back, {user?.name.split(' ')[0]}</h1>
        <p>Manage your training sessions and prepare for upcoming classes.</p>
      </header>
      <section className="workspace-highlight" aria-labelledby="next-session">
        <div>
          <p className="workspace-highlight__label">Sample session</p>
          <h2 id="next-session">Java Basics Morning Batch</h2>
          <p>Kolkata Training Centre · Room 2</p>
        </div>
        <Button onClick={() => setDetailsOpen(true)}>View session</Button>
      </section>
      <TrainerSessions />
      <Modal
        open={detailsOpen}
        onClose={() => setDetailsOpen(false)}
        title="Java Basics Morning Batch"
        description="Sample session"
        footer={<Button variant="ghost" onClick={() => setDetailsOpen(false)}>Close</Button>}
      >
        <p>7 December, 10:00–13:00 IST · Room 2, Kolkata Training Centre</p>
      </Modal>
    </div>
  )
}

export function TrainerSessions() {
  return (
    <Card>
      <CardHeader title="Upcoming sessions" action={<Badge>Sample data</Badge>} />
      <CardBody>
        <Table caption="Upcoming training sessions">
          <thead>
            <tr><th scope="col">Session</th><th scope="col">Date</th><th scope="col">Status</th></tr>
          </thead>
          <tbody>
            <tr><td>Java Basics Morning Batch</td><td>7 Dec</td><td><Badge tone="success">Scheduled</Badge></td></tr>
            <tr><td>Java Basics Practice</td><td>8 Dec</td><td><Badge tone="success">Scheduled</Badge></td></tr>
          </tbody>
        </Table>
      </CardBody>
    </Card>
  )
}

export function TrainerSessionsPage() {
  return (
    <div className="workspace-stack">
      <header className="workspace-intro"><h1>My sessions</h1><p>Review your upcoming training sessions.</p></header>
      <TrainerSessions />
    </div>
  )
}

export function TrainerHistoryPage() {
  return (
    <div className="workspace-stack">
      <header className="workspace-intro"><h1>Session history</h1><p>Sessions you’ve delivered will appear here.</p></header>
      <div><ButtonLink to={paths.trainer} variant="ghost">Back to dashboard</ButtonLink></div>
    </div>
  )
}
