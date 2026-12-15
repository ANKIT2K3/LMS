import { BookOpen, Layers, LayoutDashboard, MessageSquareText } from 'lucide-react'
import type { WorkspaceRoute } from '@/app/workspace-routes'
import { LearnerCatalogPage, LearnerDashboard, LearnerLearningPage } from './LearnerDashboard'
import { LearnerFeedbackPage } from './LearnerFeedback'

export const learnerRoutes: WorkspaceRoute[] = [
  { index: true, Component: LearnerDashboard, handle: { label: 'Dashboard', icon: LayoutDashboard } },
  { path: 'catalog', Component: LearnerCatalogPage, handle: { label: 'Course catalog', icon: Layers } },
  { path: 'my-learning', Component: LearnerLearningPage, handle: { label: 'My learning', icon: BookOpen } },
  { path: 'feedback', Component: LearnerFeedbackPage, handle: { label: 'Session feedback', icon: MessageSquareText } },
]
