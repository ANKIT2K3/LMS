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

Open the URL printed by Vite and sign in as Learner or Trainer. In the Trainer-based dev database, the demo accounts are `rahul@example.com` for Learner and `ananya@example.com` for Trainer. The password for each demo account is its email address. [Default local URL](http://localhost:5173)

## Run the backend when working on APIs or data

Install JDK 21 and start your local PostgreSQL server. Add PostgreSQL's `bin` directory to `PATH` for `createdb`. The backend defaults to the Trainer database `localhost:5432/lms_train` with the user `postgres`. Run the following in a second terminal from the repository root. The password prompt uses PowerShell 7.2 or newer.

```powershell
createdb -h localhost -p 5432 -U postgres lms_train
Set-Location .\backend
$env:DB_PASSWORD = Read-Host 'PostgreSQL password' -MaskInput
.\mvnw.cmd spring-boot:run
```

Run `createdb` only for a new database. To use an existing Trainer database, start the backend with that database's connection settings. Use `DB_URL` or `SPRING_DATASOURCE_URL` to change the JDBC URL and `DB_USERNAME` to change the user. Spring Boot listens on port 8081. See the database setup guide for migration versions and how to open an older Develop database. [Database setup guide](backend/README.md)

Vite proxies `/api` to the local backend. Use the shared Axios client for frontend API calls. For a different API base URL, copy `frontend/.env.example` to `frontend/.env.local`, update `VITE_API_BASE_URL`, and restart Vite. [Shared Axios client](frontend/src/services/api.ts)

For a browser frontend that connects directly to the backend, set `CORS_ALLOWED_ORIGINS` before starting Spring Boot. Use a comma-separated list of exact origins, including the scheme and port when applicable. Omit paths and trailing slashes. The defaults are `http://localhost:5173` and `http://127.0.0.1:5173`.

```powershell
$env:CORS_ALLOWED_ORIGINS = 'http://localhost:5173,https://lms.example.com'
```

## Find your code

| Area | Start here | Routes |
| --- | --- | --- |
| Auth | [Auth feature](frontend/src/features/auth) | `/` opens `/auth/login`. Registration and recovery use `/auth/register` and `/auth/forgot-password`. |
| Trainer | [Trainer feature](frontend/src/features/trainer) | `/trainer`, `/trainer/sessions`, `/trainer/history` |
| Learner | [Learner feature](frontend/src/features/learner) | `/learner`, `/learner/catalog`, `/learner/my-learning` |
| Shared frontend | [UI components](frontend/src/components/ui), [theme](frontend/src/theme.css), and [layouts](frontend/src/layouts) | Used across features |
| Backend | [Backend guide](backend/README.md) and [Trainer-based migrations](backend/src/main/resources/db/trainer/migration) | API and database work |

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

## Shared database and authentication

The Trainer branch supplies the base schema and demo data. V9 adds account credentials and session links. V10 creates the attendance table shared by the Trainer and Learner workspaces. Both workspaces use the same `users.user_id` and assigned role. The dev profile provisions credentials for the known demo users whose password hash is missing.

## Trainer workspace

Sign in as a trainer and open **Attendance**, then select a session. Start the session to display its rotating QR. Learners scan it from **Session check-in** or paste the token from **Manual entry token**. The trainer sees check-ins and credited hours as they arrive. Ending the session closes check-ins and keeps the attendance available for review. The roster's **Mark in progress** action updates enrollment progress.

The Trainer baseline includes course content and enrollment progress. The trainer routes use the same JWT sign-in and account IDs as the learner routes.
