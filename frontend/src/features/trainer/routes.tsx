import { CalendarDays, History, LayoutDashboard } from 'lucide-react'
import type { WorkspaceRoute } from '@/app/workspace-routes'
import { TrainerDashboard, TrainerHistoryPage, TrainerSessionsPage } from './TrainerDashboard'

export const trainerRoutes: WorkspaceRoute[] = [
  { index: true, Component: TrainerDashboard, handle: { label: 'Dashboard', icon: LayoutDashboard } },
  { path: 'sessions', Component: TrainerSessionsPage, handle: { label: 'My sessions', icon: CalendarDays } },
  { path: 'history', Component: TrainerHistoryPage, handle: { label: 'Session history', icon: History } },
]
