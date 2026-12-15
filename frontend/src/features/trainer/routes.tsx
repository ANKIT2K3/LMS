import { CalendarDays, History, LayoutDashboard, UserRound, BookOpen, TrendingUp, MessageSquareText } from 'lucide-react'
import type { WorkspaceRoute } from '@/app/workspace-routes'
import { TrainerDashboard, TrainerHistoryPage, TrainerProfilePage, TrainerSessionsPage } from './TrainerDashboard'
import { TrainerCheckInPage, TrainerCompletionPage, TrainerMaterialsPage, TrainerReportPage, TrainerSessionDetailPage } from './TrainerSessionWorkflow'
import { TrainerCohortsPage, TrainerProgressPage } from './TrainerCohorts'
import { TrainerFeedbackPage } from './TrainerFeedback'

export const trainerRoutes: WorkspaceRoute[] = [
  { index: true, Component: TrainerDashboard, handle: { label: 'Dashboard', icon: LayoutDashboard } },
  { path: 'sessions', Component: TrainerSessionsPage, handle: { label: 'My sessions', icon: CalendarDays } },
  { path: 'cohorts', Component: TrainerCohortsPage, handle: { label: 'My cohorts', icon: BookOpen } },
  { path: 'progress', Component: TrainerProgressPage, handle: { label: 'Learner progress', icon: TrendingUp } },
  { path: 'feedback', Component: TrainerFeedbackPage, handle: { label: 'Feedback', icon: MessageSquareText } },
  { path: 'sessions/:sessionId', Component: TrainerSessionDetailPage },
  { path: 'sessions/:sessionId/check-in', Component: TrainerCheckInPage },
  { path: 'sessions/:sessionId/completion', Component: TrainerCompletionPage },
  { path: 'sessions/:sessionId/materials', Component: TrainerMaterialsPage },
  { path: 'sessions/:sessionId/report', Component: TrainerReportPage },
  { path: 'history', Component: TrainerHistoryPage, handle: { label: 'Past sessions', icon: History } },
  { path: 'profile', Component: TrainerProfilePage, handle: { label: 'My profile', icon: UserRound } },
]
