import { BookOpen, Layers, LayoutDashboard } from 'lucide-react'
import type { WorkspaceRoute } from '@/app/workspace-routes'
import { LearnerDashboard, LearnerLearningPage } from './LearnerDashboard'
import { CourseCatalogPage } from './CourseCatalogPage'
import { CourseDetailPage } from './CourseDetailPage'

export const learnerRoutes: WorkspaceRoute[] = [
  { index: true, Component: LearnerDashboard, handle: { label: 'Dashboard', icon: LayoutDashboard } },
  { path: 'catalog', Component: CourseCatalogPage, handle: { label: 'Course catalog', icon: Layers } },
  { path: 'my-learning', Component: LearnerLearningPage, handle: { label: 'My learning', icon: BookOpen } },
  { path: 'catalog/:courseId', Component: CourseDetailPage },
]