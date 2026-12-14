# Contributing to the LMS frontend

## Start the app

From the repository root, run the following commands in PowerShell with Node 22.12+ or Node 20.19+. Use `npm` in place of `npm.cmd` on macOS and Linux.

```powershell
Set-Location frontend
npm.cmd ci
npm.cmd run dev
```

The app opens at the shared login page. In the development navbar, use **Preview as** to switch between Guest, Trainer, and Learner. Guest access to a protected URL goes to Login. A signed-in user opening another role’s URL goes to their own dashboard. In a production build, the preview control and mock users are disabled.

## Team ownership

| Team | Edit within | Register routes in | URL prefix |
| --- | --- | --- | --- |
| Auth | `frontend/src/features/auth/` | `routes.tsx` | `/auth` |
| Trainer | `frontend/src/features/trainer/` | `routes.tsx` | `/trainer` |
| Learner | `frontend/src/features/learner/` | `routes.tsx` | `/learner` |

Treat the UI library, theme, shared layouts, central router, API client, and dependency files as read-only within feature branches. For a shared change, coordinate a separate maintainer PR before building on it. Keep Trainer and Learner feature modules independent. Both can read the current user through `useAuth`.

```tsx
import { Button, Card, CardBody, CardHeader } from '@/components/ui'
import { useAuth } from '@/features/auth/AuthContext'
import { api } from '@/services/api'
```

Use the theme’s CSS custom properties in feature-owned styles. Reuse shared components for form controls, cards, tables, navigation, and dialogs.

## Add a route

1. Create the page component inside your team’s folder.
2. Add a relative route to your team’s `routes.tsx`. For example, the Trainer route below mounts at `/trainer/materials`.

   ```tsx
   { path: 'materials', Component: MaterialsPage, handle: { label: 'Materials', icon: FolderOpen } }
   ```

3. Use `handle` on static Trainer and Learner routes that belong in the sidebar. Omit it for detail routes with URL parameters and for Auth pages. The app mounts the team routes under the existing role guard and layout.

## Connect authentication and APIs

The Auth team owns the Login, Register, and Forgot Password placeholders. Map the API role to `trainer` or `learner` and call `setSession({ user, accessToken })` on successful authentication. The auth route uses the signed-in role and the saved destination to redirect. The shared Axios client sends the in-memory JWT to the configured API and clears the session on an authenticated 401. The backend must authorize protected requests.

The client defaults to `/api`, which Vite proxies to the Spring Boot server during development (port 8081 by default; set `VITE_PROXY_TARGET` in `.env.local` to change it). For a separate API, copy `.env.example` to `.env.local` and set `VITE_API_BASE_URL`. In production, serve `dist/` with a fallback to `index.html` for frontend routes and route `/api` to the backend when using the default base URL.

## Before opening a PR

Run `npm run build` and `npm run check:scope -- trainer origin/main` from `frontend/`, replacing the team and base branch as needed. The scope check compares committed branch changes with the base and flags shared files or another team’s files.
