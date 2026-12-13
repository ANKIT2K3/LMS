import { Award, Building2, CalendarDays, Code2, Mail, User } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { useAuth } from '@/features/auth/AuthContext'

import './Profile.css'

// ── Types ─────────────────────────────────────────────────────────────

interface ProfileData {
  designation: string
  employeeId: string
  serviceArea: string
  skillGroup: string
  skillSet: string
  memberSince: string
  role: string
}

interface DetailItem {
  icon: LucideIcon
  label: string
  value: string
}

// ── Static details; name and email come from the authenticated user ───

const profile: ProfileData = {
  designation: 'SNR_CONS',
  employeeId: '00139678',
  serviceArea: 'Engineering, AI & Data',
  skillGroup: 'Engg-PDI-Implement',
  skillSet: '.Net Azure Full Stack',
  memberSince: 'January 23, 2026',
  role: 'N/A',
}

// ── Page ──────────────────────────────────────────────────────────────

export function Profile() {
  const { user } = useAuth()
  const details: DetailItem[] = [
    { icon: Building2, label: 'Employee ID', value: profile.employeeId },
    { icon: Code2, label: 'Service Area', value: profile.serviceArea },
    { icon: Award, label: 'Skill Group', value: profile.skillGroup },
    { icon: Code2, label: 'Skill Set', value: profile.skillSet },
    { icon: CalendarDays, label: 'Member Since', value: profile.memberSince },
    { icon: User, label: 'Role', value: profile.role },
  ]

  return (
    <div className="profile-page">
      <header className="profile-page__intro">
        <h1>My Profile</h1>
        <span className="profile-page__underline" aria-hidden="true" />
        <p>Track your rewarded skill badges and profile info</p>
      </header>

      <section className="profile-card" aria-label="Profile details">
        <div className="profile-card__banner">
          <span className="profile-card__avatar" aria-hidden="true">
            <User size={44} strokeWidth={1.8} />
          </span>
          <div className="profile-card__identity">
            <h2>{user?.name ?? ''}</h2>
            <p>{profile.designation}</p>
            <p className="profile-card__email">
              <Mail size={16} aria-hidden="true" />
              {user?.email ?? ''}
            </p>
          </div>
        </div>

        <dl className="profile-card__details">
          {details.map(({ icon: Icon, label, value }) => (
            <div key={label} className="profile-card__detail">
              <Icon size={20} aria-hidden="true" />
              <div>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            </div>
          ))}
        </dl>
      </section>
    </div>
  )
}