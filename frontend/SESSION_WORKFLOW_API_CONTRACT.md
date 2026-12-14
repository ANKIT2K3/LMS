# Trainer frontend ↔ backend API contract

All routes are relative to `VITE_API_BASE_URL` (default `/api`). Bodies and responses are JSON.
Errors use one shape: `{ timestamp, status, message, fieldErrors? }`. The helper `apiMessage()` in
`src/features/trainer/trainer-utils.ts` turns it into readable text.

Cohorts are stored in the backend `courses` table, so the cohort resource is `/trainer/courses`
(see the `COHORTS` constant). Standalone sessions are called **events** (`courseId` is `null`).

## Dashboard and sessions

| Method | Route | Used by |
|---|---|---|
| GET | `/trainer/dashboard` | Dashboard counts: `courses`, `events`, `learners`, `upcomingSessions` |
| GET | `/trainer/sessions?scope=UPCOMING\|PAST\|ALL&courseId=&mode=` | Dashboard, My sessions, Past sessions |
| GET | `/trainer/sessions/{id}` | Session detail, check-in, completion, materials, summary |
| POST | `/trainer/courses/{courseId}/sessions` | Create session form (dashboard and My sessions) |
| PUT | `/trainer/sessions/{id}` | Edit a scheduled cohort session |
| DELETE | `/trainer/sessions/{id}` | Delete a scheduled cohort session (otherwise cancel it) |
| POST | `/trainer/sessions/{id}/start` | Start session |
| POST | `/trainer/sessions/{id}/complete` | Mark session completed |
| POST | `/trainer/sessions/{id}/cancel` | Cancel with `{ "reason": "..." }` |

Create / edit body: `title, description, trainingMode, venue (OFFLINE), meetingLink (ONLINE), startAt, endAt, capacity`.
Times are sent as UTC ISO strings and shown in the viewer's time zone.

## Session materials (resources attached to one session)

| Method | Route |
|---|---|
| GET / POST | `/trainer/sessions/{id}/contents` |
| PUT / DELETE | `/trainer/sessions/{id}/contents/{contentId}` |

Body: `{ title, contentUrl, durationMinutes }`.

## Cohorts

| Method | Route | Notes |
|---|---|---|
| GET / POST | `/trainer/courses` | POST also accepts `status` (`DRAFT` or `PUBLISHED`) |
| PUT | `/trainer/courses/{id}` | |
| DELETE | `/trainer/courses/{id}` | Only when the cohort has no sessions, content or learners |
| PATCH | `/trainer/courses/{id}/status` | `{ status: DRAFT \| PUBLISHED \| ARCHIVED }` |
| PATCH | `/trainer/courses/{id}/progress` | `{ status: NOT_STARTED \| IN_PROGRESS \| COMPLETED }` |
| GET | `/trainer/courses/{id}/sessions` | Sessions of one cohort |
| GET / POST | `/trainer/courses/{id}/contents` | Online cohorts only |
| PUT / DELETE | `/trainer/courses/{id}/contents/{contentId}` | |
| GET | `/locations` | Offline cohort location list |

## Learners and progress

| Method | Route | Notes |
|---|---|---|
| GET | `/trainer/learners?search=` | Active learners (max 50) |
| GET / POST | `/trainer/courses/{id}/enrollments` | Roster / assign `{ learnerIds }` (cohort must be PUBLISHED) |
| GET / POST | `/trainer/events/{id}/enrollments` | Roster / assign (event must be SCHEDULED) |
| GET | `/trainer/enrollments?courseId=&eventId=&status=` | Learner progress page |
| PATCH | `/trainer/enrollments/{id}/progress` | `{ status }`; used by check-in (IN_PROGRESS) and completion (COMPLETED) |
| DELETE | `/trainer/enrollments/{id}` | Only while NOT_STARTED |
| GET | `/trainer/profile` | My profile |

## Deliberately excluded

- QR-code generation and scanning.
- File upload controls (materials are links).
- Demo attendee, score or report data. Check-in and completion write the learner's real progress record.
