import { Award, Check, CheckCircle2, Clock3, Flame } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { paths } from '@/app/paths'
import { Badge, Card, CardBody, CardHeader } from '@/components/ui'

import './dashboard.css'

// ── Types ─────────────────────────────────────────────────────────────

type Mode = 'online' | 'onsite'

interface Training {
  id: number
  day: string
  month: string
  title: string
  time: string
  venue: string
  mode: Mode
}

interface AttendedTraining extends Training {
  hasCertificate: boolean
}

interface Certificate {
  id: number
  title: string
  issued: string
}

// ── Static data (replace with API calls when endpoints exist) ─────────

const stats: { icon: LucideIcon; value: string; label: string }[] = [
  { icon: Clock3, value: '5h 45m', label: 'Hours attended' },
  { icon: CheckCircle2, value: '4', label: 'Sessions attended' },
  { icon: Flame, value: '3', label: 'Week streak' },
  { icon: Award, value: '3', label: 'Certificates' },
]

const registered: Training[] = [
  { id: 1, day: '04', month: 'DEC', title: 'AWS re:Invent Recap', time: '4:00 PM', venue: 'Google Meet', mode: 'online' },
  { id: 2, day: '06', month: 'DEC', title: 'Spring Boot Deep Dive', time: '10:00 AM', venue: 'Lab 2, CEC', mode: 'onsite' },
]

const attended: AttendedTraining[] = [
  { id: 3, day: '28', month: 'NOV', title: 'Kubernetes Hands-on', time: '3:00 PM', venue: 'Lab 1', mode: 'onsite', hasCertificate: true },
  { id: 4, day: '20', month: 'NOV', title: 'Git & CI Essentials', time: '11:00 AM', venue: 'Lab 2, CEC', mode: 'onsite', hasCertificate: true },
  { id: 5, day: '13', month: 'NOV', title: 'Agile Ways of Working', time: '10:00 AM', venue: 'Google Meet', mode: 'online', hasCertificate: false },
  { id: 6, day: '06', month: 'NOV', title: 'Secure Coding 101', time: '2:00 PM', venue: 'MS Teams', mode: 'online', hasCertificate: true },
]

const certificates: Certificate[] = [
  { id: 1, title: 'Kubernetes Hands-on', issued: '28 Nov 2026' },
  { id: 2, title: 'Git & CI Essentials', issued: '20 Nov 2026' },
  { id: 3, title: 'Secure Coding 101', issued: '06 Nov 2026' },
]

const skills = ['Kubernetes', 'Containers', 'Git', 'CI/CD', 'Agile', 'Secure coding']

// ── Page ──────────────────────────────────────────────────────────────

export function LearnerDashboard() {
  return (
    <div className="workspace-stack my-trainings">
      <header className="workspace-intro">
        <h1>My trainings</h1>
        <p>Your progress, history and certificates in one place.</p>
      </header>

      {/* ── Stats ── */}
      <section className="my-trainings__stats" aria-label="Training summary">
        {stats.map(({ icon: Icon, value, label }) => (
          <Card key={label} className="my-trainings__stat">
            <CardBody>
              <span className="my-trainings__stat-icon"><Icon size={16} aria-hidden="true" /></span>
              <strong>{value}</strong>
              <p>{label}</p>
            </CardBody>
          </Card>
        ))}
      </section>

      {/* ── Registered ── */}
      <Card>
        <CardHeader title="Registered" />
        <CardBody className="my-trainings__list">
          {registered.map((t) => (
            <TrainingRow key={t.id} training={t}>
              <span className="my-trainings__pill">Registered</span>
            </TrainingRow>
          ))}
        </CardBody>
      </Card>

      {/* ── Attended ── */}
      <Card>
        <CardHeader title="Attended" action={<span className="my-trainings__muted">QR-verified history</span>} />
        <CardBody className="my-trainings__list">
          {attended.map((t) => (
            <TrainingRow key={t.id} training={t}>
              <div className="my-trainings__actions">
                <button type="button" className="my-trainings__btn">Materials</button>
                {t.hasCertificate && <button type="button" className="my-trainings__btn">Certificate</button>}
                <button type="button" className="my-trainings__btn my-trainings__btn--primary">Feedback</button>
              </div>
            </TrainingRow>
          ))}
        </CardBody>
      </Card>

      {/* ── Certificates ── */}
      <Card>
        <CardHeader title="Certificates" action={<span className="my-trainings__muted">{certificates.length} earned</span>} />
        <CardBody className="my-trainings__certs">
          {certificates.map((c) => (
            <article key={c.id} className="my-trainings__cert">
              <div className="my-trainings__cert-banner"><Award size={22} aria-hidden="true" /></div>
              <div className="my-trainings__cert-body">
                <h3>{c.title}</h3>
                <p>{c.issued} · QR-verified</p>
              </div>
            </article>
          ))}
        </CardBody>
      </Card>

      {/* ── Skills ── */}
      <Card>
        <CardHeader title="Skills gained" />
        <CardBody className="my-trainings__skills">
          {skills.map((s) => (
            <span key={s} className="my-trainings__skill">
              <Check size={12} aria-hidden="true" />{s}
            </span>
          ))}
        </CardBody>
      </Card>
    </div>
  )
}

// ── Sub-components ────────────────────────────────────────────────────

function TrainingRow({ training, children }: { training: Training; children: React.ReactNode }) {
  const { day, month, title, time, venue, mode } = training
  return (
    <article className="my-trainings__row">
      <span className={`my-trainings__date my-trainings__date--${mode}`}>
        <strong>{day}</strong>
        <small>{month}</small>
      </span>
      <div className="my-trainings__row-info">
        <h3>{title}</h3>
        <p>
          <span>{time}</span>
          <span aria-hidden="true">·</span>
          <span>{venue}</span>
          <span aria-hidden="true">·</span>
          <span>{mode === 'online' ? 'Online' : 'On site'}</span>
        </p>
      </div>
      {children}
    </article>
  )
}

// ── LearnerCatalogPage (unchanged) ────────────────────────────────────

export function LearnerCatalogPage() {
  const navigate = useNavigate()
  return (
    <div className="workspace-stack">
      <header className="workspace-intro"><h1>Course catalog</h1><p>Browse courses and training sessions.</p></header>
      <Card style={{ cursor: 'pointer' }} onClick={() => navigate(`${paths.learner}/catalog/java-basics`)}>
        <CardHeader title="Java Basics" action={<Badge>Sample course</Badge>} />
        <CardBody><p>Practice core Java concepts in an instructor-led course.</p></CardBody>
      </Card>
    </div>
  )
}