import { CalendarDays, ClipboardCheck, LayoutDashboard, BookOpen, TrendingUp, MessageSquareText } from 'lucide-react'
import { Navigate } from 'react-router-dom'
import { paths } from '@/app/paths'
import type { WorkspaceRoute } from '@/app/workspace-routes'
import { TrainerDashboard, TrainerHistoryPage, TrainerProfilePage, TrainerSessionsPage } from './TrainerDashboard'
import { TrainerCheckInPage, TrainerCompletionPage, TrainerMaterialsPage, TrainerReportPage, TrainerSessionDetailPage } from './TrainerSessionWorkflow'
import { TrainerCohortsPage, TrainerProgressPage } from './TrainerCohorts'
import { TrainerCohortDetailPage } from './TrainerCohortDetail'
import { TrainerFeedbackPage } from './TrainerFeedback'
import { TrainerAttendancePage } from './TrainerAttendance'

export const trainerRoutes: WorkspaceRoute[] = [
  { index: true, Component: TrainerDashboard, handle: { label: 'Dashboard', icon: LayoutDashboard } },
  { path: 'sessions', Component: TrainerSessionsPage, handle: { label: 'My sessions', icon: CalendarDays } },
  { path: 'attendance', Component: TrainerAttendancePage, handle: { label: 'Attendance', icon: ClipboardCheck } },
  { path: 'cohorts', Component: TrainerCohortsPage, handle: { label: 'My cohorts', icon: BookOpen } },
  { path: 'cohorts/:cohortId', Component: TrainerCohortDetailPage },
  { path: 'progress', Component: TrainerProgressPage, handle: { label: 'Learner progress', icon: TrendingUp } },
  { path: 'feedback', Component: TrainerFeedbackPage, handle: { label: 'Feedback', icon: MessageSquareText } },
  { path: 'sessions/past', Component: TrainerHistoryPage },
  { path: 'sessions/:sessionId', Component: TrainerSessionDetailPage },
  { path: 'sessions/:sessionId/check-in', Component: TrainerCheckInPage },
  { path: 'sessions/:sessionId/completion', Component: TrainerCompletionPage },
  { path: 'sessions/:sessionId/materials', Component: TrainerMaterialsPage },
  { path: 'sessions/:sessionId/report', Component: TrainerReportPage },
  // Old bookmark: Past sessions now lives under My sessions.
  { path: 'history', element: <Navigate to={`${paths.trainer}/sessions/past`} replace /> },
  // Not in the menu: opened from the user block at the bottom of the sidebar.
  { path: 'profile', Component: TrainerProfilePage },
]
