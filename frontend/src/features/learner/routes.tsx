import {
  CalendarDays,
  Layers,
  LayoutDashboard,
  ScanLine,
  MessageSquareText,
} from 'lucide-react'

import type { WorkspaceRoute } from '@/app/workspace-routes'

import { LearnerDashboard } from './LearnerDashboard'
import { EventCatalogPage } from './EventCatalogPage'
import { EventDetailPage } from './EventDetailPage'
import { LearningTrackDetailPage } from './LearningTrackDetailPage'
import { LearningTracksPage } from './LearningTracksPage'
import { ScanAttendancePage } from './ScanAttendancePage'
import { SessionDetailPage } from './SessionDetailPage'
import { LearnerFeedbackPage } from './LearnerFeedback'

export const learnerRoutes: WorkspaceRoute[] = [
  {
    index: true,
    Component: EventCatalogPage,
    handle: {
      label: 'Events',
      icon: CalendarDays,
    },
  },
  {
    path: 'tracks',
    Component: LearningTracksPage,
    handle: {
      label: 'Tracks',
      icon: Layers,
    },
  },
  {
    path: 'tracks/:trackId',
    Component: LearningTrackDetailPage,
  },
  {
    path: 'tracks/:trackId/sessions/:sessionId',
    Component: SessionDetailPage,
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
    path: 'check-in',
    Component: ScanAttendancePage,
    handle: {
      label: 'Session check-in',
      icon: ScanLine,
    },
  },
  {
    path: 'feedback',
    Component: LearnerFeedbackPage,
    handle: {
      label: 'Session feedback',
      icon: MessageSquareText,
    },
  },
  {
    path: 'catalog/:eventId',
    Component: EventDetailPage,
  },
]