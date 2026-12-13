# LMS API Documentation

Base URL: `http://localhost:8081`  
Authentication: **HTTP Basic Auth** (username = email, password = email for dev/testing)

---

## Response Envelope

```json
{
  "message": "Human-readable status message",
  "data": {}
}
```

---

## Data Model

```
Cohort (courses)              Session (sessions)
─────────────────             ───────────────────────────────────────
Grouped training program      First-class entity with its own details
title, description            title, description, trainingMode
trainer, location             trainer, location, venue
startDate, endDate            startAt, endAt, durationHours
durationHours, status         status, progressStatus
                              course_id → nullable (null = standalone)

Enrollment
──────────────────────────────────────────────────────────────
Cohort enrollment  → course_id SET,  session_id NULL
                    auto-enrolls learner in ALL cohort sessions
Session enrollment → course_id NULL, session_id SET
                    enroll in a single session directly
```

---

## Cohort Object

```json
{
  "id": 1,
  "title": "Java Basics",
  "description": "Core Java for beginners",
  "trainingMode": "OFFLINE",
  "startDate": "2026-12-05",
  "endDate": "2026-12-11",
  "durationHours": 15.00,
  "status": "PUBLISHED",
  "progressStatus": "IN_PROGRESS",
  "trainer": { "id": 1, "name": "Ananya Sen", "email": "ananya@example.com" },
  "location": { "id": 1, "name": "Deloitte Kolkata", "city": "KOLKATA" }
}
```

---

## Session Object

Sessions are self-contained. `cohort` is null for standalone sessions.

```json
{
  "sessionId": 4,
  "title": "Java Basics - Exception Handling",
  "description": "Checked vs unchecked exceptions, try-catch-finally",
  "venue": "Room 101",
  "startAt": "2026-12-10T04:30:00Z",
  "endAt": "2026-12-10T07:30:00Z",
  "capacity": 30,
  "status": "SCHEDULED",
  "trainingMode": "OFFLINE",
  "progressStatus": "NOT_STARTED",
  "durationHours": 3.00,
  "trainer": { "id": 1, "name": "Ananya Sen", "email": "ananya@example.com" },
  "location": { "id": 1, "name": "Deloitte Kolkata", "city": "KOLKATA" },
  "cohort": {
    "id": 1,
    "title": "Java Basics",
    "description": "Core Java for beginners",
    "startDate": "2026-12-05",
    "endDate": "2026-12-11",
    "durationHours": 15.00,
    "status": "PUBLISHED",
    "progressStatus": "IN_PROGRESS"
  }
}
```

| Field | Type | Notes |
|-------|------|-------|
| `sessionId` | number | |
| `title` | string | |
| `description` | string \| null | |
| `venue` | string \| null | null for online |
| `startAt` / `endAt` | ISO 8601 UTC | |
| `capacity` | number \| null | |
| `status` | enum | `SCHEDULED` `ONGOING` `COMPLETED` `CANCELLED` |
| `trainingMode` | enum | `ONLINE` `OFFLINE` |
| `progressStatus` | enum | `NOT_STARTED` `IN_PROGRESS` `COMPLETED` |
| `durationHours` | decimal \| null | |
| `trainer` | object | |
| `location` | object \| null | null for online |
| `cohort` | object \| null | null for standalone sessions |

---

## Health Check

```
GET /                    Auth: none
GET /api/health          Auth: none
```

---

## Auth

### Login

```
POST /api/auth/login     Auth: none
```

**Request body**
```json
{ "email": "sohel@example.com", "password": "sohel@example.com" }
```

**Response `200`**
```json
{
  "message": "Login successful",
  "data": {
    "email": "sohel@example.com",
    "fullName": "Sohel Datta",
    "role": "LEARNER",
    "token": "eyJhbGci..."
  }
}
```

Use the `token` as a `Bearer` token in the `Authorization` header for all protected endpoints:
```
Authorization: Bearer eyJhbGci...
```

| Status | Message |
|--------|---------|
| `401` | `"Invalid credentials"` |

---

## Session APIs  _(public — no auth required)_

### Browse all sessions

```
GET /api/sessions
```

Returns every session (cohort-linked and standalone), ordered by start time.

**Response `200`**
```json
{
  "message": "16 sessions found",
  "data": [ /* Session Object[] */ ]
}
```

| Condition | Message |
|-----------|---------|
| Found | `"N sessions found"` |
| Empty | `"No sessions available"` |

---

### Get session by ID

```
GET /api/sessions/{sessionId}
```

**Response `200`**
```json
{ "message": "Session fetched successfully", "data": { /* Session Object */ } }
```

| Status | Message |
|--------|---------|
| `404` | `"Session not found"` |

---

## Cohort (Course) APIs  _(public — no auth required)_

### List all cohorts

```
GET /api/all-courses
```

**Response `200`**
```json
{
  "message": "Showing 6 courses",
  "data": [ /* Cohort Object[] */ ]
}
```

---

### Get cohort by ID

```
GET /api/courses/{courseId}
```

**Response `200`**
```json
{ "message": "Course fetched successfully", "data": { /* Cohort Object */ } }
```

| Status | Message |
|--------|---------|
| `404` | `"Course not found"` |

---

### Get sessions for a cohort

```
GET /api/courses/{courseId}/sessions
```

Returns all sessions belonging to a cohort, ordered by start time.

**Response `200`**
```json
{
  "message": "5 sessions found",
  "data": [ /* Session Object[] */ ]
}
```

| Condition | Message |
|-----------|---------|
| Found | `"N sessions found"` |
| Empty | `"No sessions found for this course"` |

---

## Learner APIs  _(auth: LEARNER role)_

Dev credentials: `sohel@example.com` / `sohel@example.com`

---

### Enroll in a cohort

Enrolls in the cohort **and auto-enrolls in all its sessions**.

```
POST /api/learner/courses/{courseId}/enroll
```

**Response `201`**
```json
{
  "message": "You have successfully enrolled in the course",
  "data": {
    "enrollmentId": 1,
    "learnerId": 5,
    "courseId": 1,
    "sessionId": null,
    "enrolledAt": "2026-12-07T14:19:41Z"
  }
}
```

| Status | Message |
|--------|---------|
| `404` | `"Course not found or not available"` |
| `409` | `"Already enrolled in this course"` |
| `403` | `"Only learners can perform this action"` |

---

### Enroll in a single session

Enroll directly in one session (standalone or cohort session).

```
POST /api/learner/sessions/{sessionId}/enroll
```

**Response `201`**
```json
{
  "message": "You have successfully enrolled in the session",
  "data": {
    "enrollmentId": 7,
    "learnerId": 5,
    "courseId": null,
    "sessionId": 12,
    "enrolledAt": "2026-12-07T14:20:00Z"
  }
}
```

| Status | Message |
|--------|---------|
| `409` | `"Already enrolled in this session"` |
| `403` | `"Only learners can perform this action"` |

### Submit session feedback

Submit one rating and required comment for an enrolled session. Cohort enrollment
also grants access to feedback for each session in that cohort.

```http
POST /api/learner/sessions/{sessionId}/feedback
Authorization: Bearer <token>
Content-Type: application/json

{ "rating": 5, "comment": "The practical exercises were useful." }
```

Rating must be from 1 to 5; comment must contain non-whitespace text and be at
most 1000 characters. A learner can submit feedback once per session.

| Status | Result |
|---|---|
| `200` | Feedback submitted successfully |
| `403` | Learner is not enrolled in the session |
| `404` | Session not found |
| `409` | Feedback was already submitted |
| `400` | Rating or comment is invalid |

### View session feedback

Returns the signed-in learner's own feedback, or `data: null` if they have not
submitted feedback yet. The learner must be enrolled in the session.

```http
GET /api/learner/sessions/{sessionId}/feedback
Authorization: Bearer <token>
```

```json
{ "message": "Feedback fetched successfully", "data": { "rating": 5, "comment": "The practical exercises were useful." } }
```

### List sessions with submitted feedback

Returns session IDs for which the signed-in learner has submitted feedback.

```http
GET /api/learner/feedback/session-ids
Authorization: Bearer <token>
```

```json
{ "message": "Submitted feedback sessions loaded", "data": [12, 18] }
```

---

### My enrolled cohorts

```
GET /api/learner/my-courses
```

**Response `200`**
```json
{
  "message": "You are enrolled in 2 courses",
  "data": [
    {
      "enrollmentId": 1,
      "enrolledAt": "2026-12-07T14:19:41Z",
      "courseId": 1,
      "title": "Java Basics",
      "description": "Core Java for beginners",
      "trainingMode": "OFFLINE",
      "startDate": "2026-12-05",
      "endDate": "2026-12-11",
      "durationHours": 15.00,
      "status": "PUBLISHED",
      "progressStatus": "IN_PROGRESS",
      "trainer": { "id": 1, "name": "Ananya Sen", "email": "ananya@example.com" },
      "location": { "id": 1, "name": "Deloitte Kolkata", "city": "KOLKATA" }
    }
  ]
}
```

| Condition | Message |
|-----------|---------|
| Has enrollments | `"You are enrolled in N courses"` |
| None | `"You have not enrolled in any courses yet"` |

---

### My sessions (all enrolled)

All sessions the learner is enrolled in (via cohort or direct), all statuses, ordered by start time.

```
GET /api/learner/sessions
```

**Response `200`**
```json
{
  "message": "You are enrolled in 8 sessions",
  "data": [ /* Session Object[] */ ]
}
```

| Condition | Message |
|-----------|---------|
| Has sessions | `"You are enrolled in N sessions"` |
| None | `"You have no enrolled sessions"` |

---

### My upcoming sessions

Future `SCHEDULED` sessions the learner is enrolled in, ordered by start time.

```
GET /api/learner/sessions/upcoming
```

**Response `200`**
```json
{
  "message": "You have 3 upcoming sessions",
  "data": [ /* Session Object[] */ ]
}
```

| Condition | Message |
|-----------|---------|
| Has sessions | `"You have N upcoming sessions"` |
| None | `"No upcoming sessions"` |

---

### My completed sessions

`COMPLETED` sessions the learner is enrolled in, most recent first.

```
GET /api/learner/sessions/completed
```

**Response `200`**
```json
{
  "message": "You have 5 completed sessions",
  "data": [ /* Session Object[] */ ]
}
```

| Condition | Message |
|-----------|---------|
| Has sessions | `"You have N completed sessions"` |
| None | `"No completed sessions"` |

---

### Dashboard

```
GET /api/learner/dashboard
```

**Response `200`**
```json
{
  "message": "Dashboard loaded successfully",
  "data": {
    "totalRegisteredCourses": 2,
    "totalLearningHours": 25.00,
    "upcomingSessions": [
      {
        "sessionId": 4,
        "courseId": 1,
        "courseTitle": "Java Basics",
        "sessionTitle": "Java Basics - Exception Handling",
        "venue": "Room 101",
        "startAt": "2026-12-10T04:30:00Z",
        "endAt": "2026-12-10T07:30:00Z",
        "capacity": 30
      },
      {
        "sessionId": 12,
        "courseId": null,
        "courseTitle": "Cybersecurity Essentials",
        "sessionTitle": "Cybersecurity Essentials",
        "venue": "Seminar Hall",
        "startAt": "2027-01-26T04:30:00Z",
        "endAt": "2027-01-26T11:30:00Z",
        "capacity": 35
      }
    ]
  }
}
```

> `courseId` is `null` for standalone sessions. `courseTitle` falls back to the session title.

| Field | Description |
|-------|-------------|
| `totalRegisteredCourses` | Count of cohort enrollments |
| `totalLearningHours` | Sum of cohort `durationHours` |
| `upcomingSessions` | Next 10 SCHEDULED sessions (cohort + direct), by start time |

---

## Attendance APIs  _(QR check-in)_

Learner scans a trainer's QR code (or pastes the token). The QR token is
HMAC-SHA256 signed, embeds the session id, and expires after 30 seconds —
a photographed QR is useless. Attendance is recorded once per
(session, learner) while the session is `ONGOING`, and credits the session's
`duration_hours` as learning time.

### Scan a QR token

```
POST /api/learner/attendance/scan          (LEARNER)
{ "token": "v1.42.1765... .AbCd..." }
→ 201 { message, data: { sessionId, sessionTitle, trainerName, learnerName,
      markedAt, attendanceStatus, creditedMinutes, creditedHours } }
```

Errors: `409` not ONGOING yet · `410` session ended · `403` not enrolled ·
`409` already recorded (duplicate check-in).

### My attendance history

```
GET /api/learner/attendance/history        (LEARNER)
→ { message, data: { learnerName, totalSessions, totalMinutes, totalHours,
      records: [{ sessionId, sessionTitle, trainerName, trainingDate,
                 markedAt, attendanceStatus, creditedMinutes }] } }
```

### Trainer: issue a QR code for a live session

```
GET /api/trainer/sessions/{sessionId}/attendance-qr   (TRAINER, session owner)
→ { message, data: { token, qrImageDataUrl, expiresAt, serverTime,
      validForSeconds } }
```

The trainer dashboard polls this endpoint while the session is ONGOING so
learners always have a live code to scan.

---

## Complete API Surface

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `GET` | `/api/health` | None | Health check |
| `GET` | `/api/sessions` | None | Browse all sessions |
| `GET` | `/api/sessions/{sessionId}` | None | Get session by ID |
| `GET` | `/api/all-courses` | Any | List all cohorts |
| `GET` | `/api/courses/{courseId}` | Any | Get cohort by ID |
| `GET` | `/api/courses/{courseId}/sessions` | Any | Sessions in a cohort |
| `POST` | `/api/learner/courses/{courseId}/enroll` | LEARNER | Enroll in cohort + all its sessions |
| `POST` | `/api/learner/sessions/{sessionId}/enroll` | LEARNER | Enroll in a single session |
| `POST` | `/api/learner/sessions/{sessionId}/feedback` | LEARNER | Submit one session rating and comment |
| `GET` | `/api/learner/sessions/{sessionId}/feedback` | LEARNER | View own session feedback |
| `GET` | `/api/learner/feedback/session-ids` | LEARNER | List own sessions with submitted feedback |
| `GET` | `/api/learner/my-courses` | LEARNER | My enrolled cohorts |
| `GET` | `/api/learner/sessions` | LEARNER | All my enrolled sessions |
| `GET` | `/api/learner/sessions/upcoming` | LEARNER | My upcoming sessions |
| `GET` | `/api/learner/sessions/completed` | LEARNER | My completed sessions |
| `GET` | `/api/learner/dashboard` | LEARNER | Dashboard summary |
| `POST` | `/api/learner/attendance/scan` | LEARNER | Record attendance from a QR token |
| `GET` | `/api/learner/attendance/history` | LEARNER | My attendance + credited hours |
| `GET` | `/api/trainer/sessions/{sessionId}/attendance-qr` | TRAINER | Issue a live attendance QR code |

---

## Dev Test Users

| Role | Email | Password |
|------|-------|----------|
| LEARNER | sohel@example.com | sohel@example.com |
| LEARNER | sneha@example.com | sneha@example.com |
| LEARNER | amit@example.com | amit@example.com |
| LEARNER | pooja@example.com | pooja@example.com |
| LEARNER | nikhil@example.com | nikhil@example.com |
| LEARNER | divya@example.com | divya@example.com |
| TRAINER | ananya@example.com | ananya@example.com |
| TRAINER | arjun@example.com | arjun@example.com |
| TRAINER | priya@example.com | priya@example.com |
| TRAINER | karan@example.com | karan@example.com |

---

## Notes

- All timestamps are UTC ISO 8601.
- Dates (`startDate`, `endDate`) are `YYYY-MM-DD`.
- `location` and `venue` are `null` for online sessions.
- `cohort` is `null` for standalone sessions (not part of any cohort).
- Enrolling in a cohort auto-enrolls the learner in all sessions of that cohort.
- Only `PUBLISHED` cohorts can be enrolled in — `DRAFT`/`ARCHIVED` return `404`.
- Dashboard includes sessions from both cohort enrollments and direct session enrollments.
