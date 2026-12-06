# Trainer Session Workflow – frontend/API contract

The session workflow UI is prepared to use live PostgreSQL-backed data through the Spring Boot API. It does not create demo attendees, scores, materials, or reports. If the API/database is unavailable, the page displays an empty/disconnected state and offers retry.

## Required API routes

All routes are relative to the configured `VITE_API_BASE_URL` (default `/api`). Responses should be JSON.

| Method | Route | Expected response / body |
|---|---|---|
| GET | `/trainer/dashboard` | `{ "upcomingSessions": Session[] }` (existing dashboard route) |
| GET | `/trainer/sessions/{sessionId}/attendees` | `Attendee[]` with `id`, `name`, optional `email`, `status`, optional `score` |
| PATCH | `/trainer/sessions/{sessionId}/attendees/{attendeeId}/check-in` | Body `{ "status": "CHECKED_IN" }` |
| PATCH | `/trainer/sessions/{sessionId}/attendees/{attendeeId}/completion` | Body `{ "completed": true, "score": number | null }` |
| POST | `/trainer/sessions/{sessionId}/completion` | Persist/finalize session completion summary; body `{}` |
| GET | `/trainer/sessions/{sessionId}/materials` | `Material[]` with `id`, `title`, optional `fileName`, optional `url` |
| GET | `/trainer/sessions/{sessionId}/report` | `{ "summary": string, "rating": number }` |
| POST | `/trainer/sessions/{sessionId}/report` | Body `{ "summary": string, "rating": number }` |

The current backend does not yet implement all these routes. The frontend is ready to call them, but the corresponding backend controllers/services and database tables must be added before live actions can persist. The session detail header currently finds the session in the existing `/trainer/dashboard` upcoming-session list; supporting past sessions requires a `GET /trainer/sessions/{sessionId}` route and a frontend switch to that route.

## Deliberately excluded

- QR-code generation/scanning.
- Document upload controls.
- Local/demo attendee or score data.
