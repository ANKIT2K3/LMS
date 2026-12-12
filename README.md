# LMS developer guide

LMS is a learning management system with separate Trainer and Learner workspaces. The React frontend supports local role previews, and the Spring Boot backend uses Flyway to initialize PostgreSQL.

## Run the frontend

Install Node.js 20.19+ on the 20.x line, or Node.js 22.12 or newer. The commands below use PowerShell.

Run these commands from the repository root.

```powershell
Set-Location .\frontend
npm.cmd ci
npm.cmd run dev
```

Open the URL printed by Vite and sign in as Learner or Trainer. Login and registration use the backend; password reset is not implemented. In the dev profile, the learner demo login is `sohel@example.com` / `sohel@example.com`; trainer is `ananya@example.com` / `ananya@example.com`. [Default local URL](http://localhost:5173)

## Run the backend when working on APIs or data

Install JDK 21 and start your local PostgreSQL server. Add PostgreSQL's `bin` directory to `PATH` for `createdb`. The backend defaults to `localhost:5432/lms_db` with the user `postgres`. Run the following in a second terminal from the repository root. The password prompt uses PowerShell 7.2 or newer.

```powershell
createdb -h localhost -p 5432 -U postgres lms_db
Set-Location .\backend
$env:DB_PASSWORD = Read-Host 'PostgreSQL password' -MaskInput
.\mvnw.cmd spring-boot:run
```

Create the database once. If your PostgreSQL user or port differs, use that value in `createdb` and set `DB_USERNAME` or `SPRING_DATASOURCE_URL` before running the wrapper. For port 5432, the datasource URL is `jdbc:postgresql://localhost:5432/lms_db`. Spring Boot listens on port 8081, and Flyway creates the schema and loads development seed data on first startup. See the [database setup guide](backend/README.md) for details.

Vite proxies `/api` to the local backend. Use the shared Axios client for frontend API calls. For a different API base URL, copy `frontend/.env.example` to `frontend/.env.local`, update `VITE_API_BASE_URL`, and restart Vite. [Shared Axios client](frontend/src/services/api.ts)

## Find your code

| Area | Start here | Routes |
| --- | --- | --- |
| Auth | [Auth feature](frontend/src/features/auth) | `/` opens `/auth/login`. Registration and recovery use `/auth/register` and `/auth/forgot-password`. |
| Trainer | [Trainer feature](frontend/src/features/trainer) | `/trainer`, `/trainer/sessions`, `/trainer/history` |
| Learner | [Learner feature](frontend/src/features/learner) | `/learner`, `/learner/catalog`, `/learner/my-learning` |
| Shared frontend | [UI components](frontend/src/components/ui), [theme](frontend/src/theme.css), and [layouts](frontend/src/layouts) | Used across features |
| Backend | [Java package guide](backend/README.md#java-packages) and [Flyway migrations](backend/src/main/resources/db/migration) | API and database work |

On a feature branch, keep feature code in your team's folder. Import reusable UI from `@/components/ui` and use the theme's CSS variables in feature styles. Coordinate changes to shared files in a maintainer PR. See the [frontend contribution guide](frontend/CONTRIBUTING.md) for team ownership and auth integration.

## Add a page

For example, to add a **Materials** page for the Trainer team, create `frontend/src/features/trainer/MaterialsPage.tsx`.

```tsx
import { Card, CardBody, CardHeader } from '@/components/ui'

export function MaterialsPage() {
  return (
    <div className="workspace-stack">
      <header className="workspace-intro">
        <h1>Session materials</h1>
      </header>
      <Card>
        <CardHeader title="Files" />
        <CardBody><p>No session materials yet.</p></CardBody>
      </Card>
    </div>
  )
}
```

Add `FolderOpen` to the existing `lucide-react` import and import `MaterialsPage` from `./MaterialsPage`. Append the entry below to `trainerRoutes`. [Trainer route file](frontend/src/features/trainer/routes.tsx)

```tsx
{ path: 'materials', Component: MaterialsPage, handle: { label: 'Materials', icon: FolderOpen } },
```

Sign in as **Trainer** and select **Materials** in the sidebar to open `/trainer/materials`. Each team registers routes in its own `routes.tsx`. The router applies the team's layout and access rules, and a `handle` adds a static Trainer or Learner route to the sidebar. Detail routes with URL parameters can omit `handle`.

## Check your changes

Run these checks from `frontend/` before opening a PR.

```powershell
npm.cmd run build
npm.cmd run check:scope -- trainer origin/main
```

Replace `trainer` with your team and `origin/main` with your PR base if needed. The build includes TypeScript checking. The scope check reviews committed changes against the base branch. Sign in with the appropriate role to walk through your new page and its navigation.

## Learner and Auth integration

This worktree uses the Learner schema as the source of truth. Authentication maps directly to `users.user_id` and `users.role_id`, referencing `roles`. There are no separate auth user or role tables. Migration V8 adds only `users.password_hash`; existing learning records and relationships remain unchanged. An account has one role, and registration cannot add or replace a role on an existing account.

Run Flyway against a database created from the Learner migrations. Older starter-schema databases have different V1/V2 checksums: use a separate database or plan an explicit data migration; do not reset their migration history. Existing profiles with no password hash cannot sign in until credentials are provisioned. Only the dev profile provisions the known demo users, without overwriting existing hashes.
