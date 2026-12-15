import { createBrowserRouter, Navigate, Outlet, ScrollRestoration } from 'react-router-dom'
import { paths } from './paths'
import { workspaceLinks } from './workspace-routes'
import { DevRoleSwitcher } from '@/features/auth/DevRoleSwitcher'
import { GuestRoute, ProtectedRoute } from '@/features/auth/ProtectedRoute'
import { authRoutes } from '@/features/auth/routes'
import { learnerRoutes } from '@/features/learner/routes'
import { trainerRoutes } from '@/features/trainer/routes'
import { AuthLayout } from '@/layouts/AuthLayout'
import { LearnerLayout } from '@/layouts/LearnerLayout'
import { TrainerLayout } from '@/layouts/TrainerLayout'
import { NotFoundPage } from '@/pages/NotFoundPage'

const preview = import.meta.env.DEV ? <DevRoleSwitcher /> : undefined

function RootRoute() {
  return <><Outlet /><ScrollRestoration /></>
}

export const router = createBrowserRouter([
  {
    element: <RootRoute />,
    children: [
      { index: true, element: <Navigate to={paths.login} replace /> },
      {
        path: paths.auth,
        element: <GuestRoute />,
        children: [{ element: <AuthLayout preview={preview} />, children: authRoutes }],
      },
      {
        path: paths.trainer,
        element: <ProtectedRoute role="trainer" />,
        children: [{
          element: <TrainerLayout links={workspaceLinks(paths.trainer, trainerRoutes)} preview={preview} profilePath={`${paths.trainer}/profile`} />,
          children: trainerRoutes,
        }],
      },
      {
        path: paths.learner,
        element: <ProtectedRoute role="learner" />,
        children: [{
          element: <LearnerLayout links={workspaceLinks(paths.learner, learnerRoutes)} preview={preview} />,
          children: learnerRoutes,
        }],
      },
      {
        element: <AuthLayout preview={preview} />,
        children: [{ path: '*', Component: NotFoundPage }],
      },
    ],
  },
])
