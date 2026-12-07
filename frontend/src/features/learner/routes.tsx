import { BookOpen, Layers, LayoutDashboard } from 'lucide-react'

import type { WorkspaceRoute } from '@/app/workspace-routes'

import { LearnerDashboard } from './LearnerDashboard'
import { MyLearningPage } from './MyLearningPage'
import { EventCatalogPage } from './EventCatalogPage'
import { EventDetailPage } from './EventDetailPage'

export const learnerRoutes: WorkspaceRoute[] = [
  {
    index: true,
    Component: EventCatalogPage,
    handle: {
      label: 'Event catalog',
      icon: Layers,
    },
  },
  {
    path: 'my-trainings',
    Component: LearnerDashboard,
    handle: {
      label: 'My Trainings',
      icon: LayoutDashboard,
    },
  },
  {
    path: 'my-learning',
    Component: MyLearningPage,
    handle: {
      label: 'My sessions',
      icon: BookOpen,
    },
  },
  {
    path: 'catalog/:eventId',
    Component: EventDetailPage,
  },
]
