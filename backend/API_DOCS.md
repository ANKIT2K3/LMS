# LMS API Documentation

Base URL: `http://localhost:8081`  
Authentication: **HTTP Basic Auth** (username = email, password = email for dev/testing)

---

## Response Envelope

Every API response is wrapped in a standard envelope:

```json
{
  "message": "Human-readable message shown as a toast",
  "data": {}
}
```

| Field | Description |
|-------|-------------|
| `message` | Always present. Show this directly as a toast notification on the frontend. |
| `data` | The actual payload — object, array, or string depending on the endpoint. |

---

## Course Object

All course-related endpoints return this structure:

```json
{
  "id": 1,
  "title": "Java Basics",
  "description": "Core Java for beginners",
  "trainingMode": "OFFLINE",
  "startDate": "2026-12-07",
  "endDate": "2026-12-11",
  "durationHours": 15.00,
  "status": "PUBLISHED",
  "progressStatus": "IN_PROGRESS",
  "trainer": {
    "id": 1,
    "name": "Ananya Sen",
    "email": "ananya@example.com"
  },
  "location": {
    "id": 1,
    "name": "Kolkata Training Centre",
    "city": "KOLKATA"
  }
}
```

> `location` is `null` for `ONLINE` courses.

| Field | Type | Description |
|-------|------|-------------|
| `id` | number | Course ID |
| `title` | string | Course title |
| `description` | string | Course description |
| `trainingMode` | `ONLINE` \| `OFFLINE` | Delivery mode |
| `startDate` | date | Course start date |
| `endDate` | date | Course end date |
| `durationHours` | decimal | Total hours |
| `status` | `DRAFT` \| `PUBLISHED` \| `ARCHIVED` | Course status |
| `progressStatus` | `NOT_STARTED` \| `IN_PROGRESS` \| `COMPLETED` | Progress |
| `trainer.id` | number | Trainer user ID |
| `trainer.name` | string | Trainer full name |
| `trainer.email` | string | Trainer email |
| `location.id` | number \| null | Location ID |
| `location.name` | string \| null | Location name |
| `location.city` | string \| null | City |

---

## Session Object

Both session endpoints return this structure:

```json
{
  "sessionId": 4,
  "title": "Java Basics - Exception Handling",
  "venue": "Room 101",
  "startAt": "2026-12-10T04:30:00Z",
  "endAt": "2026-12-10T07:30:00Z",
  "capacity": 30,
  "status": "SCHEDULED",
  "course": {
    "id": 1,
    "title": "Java Basics",
    "description": "Core Java for beginners",
    "trainingMode": "OFFLINE",
    "startDate": "2026-12-07",
    "endDate": "2026-12-11",
    "durationHours": 15.00,
    "status": "PUBLISHED",
    "progressStatus": "IN_PROGRESS",
    "trainer": { "id": 1, "name": "Ananya Sen", "email": "ananya@example.com" },
    "location": { "id": 1, "name": "Kolkata Training Centre", "city": "KOLKATA" }
  }
}
```

> `venue` is `null` for online sessions. `course.location` is `null` for online courses.

| Field | Type | Description |
|-------|------|-------------|
| `sessionId` | number | Session ID |
| `title` | string | Session title |
| `venue` | string \| null | Room/venue — `null` for online |
| `startAt` | ISO 8601 timestamp | Session start (UTC) |
| `endAt` | ISO 8601 timestamp | Session end (UTC) |
| `capacity` | number | Max participants |
| `status` | `SCHEDULED` \| `ONGOING` \| `COMPLETED` \| `CANCELLED` | Session status |
| `course` | object | Full course details (see Course Object) |

---

### Health Check

```
GET /api/health
```

No auth required.

**Response `200`**
```json
{
  "message": "Service is up and running",
  "data": "UP"
}
```

---

## Course APIs

### 1. List All Courses

```
GET /api/all-courses
```

**Auth:** Any authenticated user

**Response `200`**
```json
{
  "message": "Showing 10 courses",
  "data": [
    {
      "id": 1,
      "title": "Java Basics",
      "trainingMode": "OFFLINE",
      "startDate": "2026-12-07",
      "endDate": "2026-12-11",
      "durationHours": 15.00,
      "status": "PUBLISHED",
      "progressStatus": "IN_PROGRESS",
      "trainer": { "id": 1, "name": "Ananya Sen", "email": "ananya@example.com" },
      "location": { "id": 1, "name": "Kolkata Training Centre", "city": "KOLKATA" }
    },
    {
      "id": 6,
      "title": "React for Beginners",
      "trainingMode": "ONLINE",
      "trainer": { "id": 2, "name": "Arjun Roy", "email": "arjun@example.com" },
      "location": null
    }
  ]
}
```

**Message variations**

| Condition | Message |
|-----------|---------|
| Courses found | `"Showing 10 courses"` |
| None | `"No courses are available at the moment"` |

---

### 2. Get Course by ID

```
GET /api/courses/{courseId}
```

**Auth:** Any authenticated user  
**Path param:** `courseId`

**Response `200`**
```json
{
  "message": "Course fetched successfully",
  "data": {
    "id": 1,
    "title": "Java Basics",
    "description": "Core Java for beginners",
    "trainingMode": "OFFLINE",
    "startDate": "2026-12-07",
    "endDate": "2026-12-11",
    "durationHours": 15.00,
    "status": "PUBLISHED",
    "progressStatus": "IN_PROGRESS",
    "trainer": { "id": 1, "name": "Ananya Sen", "email": "ananya@example.com" },
    "location": { "id": 1, "name": "Kolkata Training Centre", "city": "KOLKATA" }
  }
}
```

**Error responses**

| Status | Message |
|--------|---------|
| `404` | `"Course not found"` |

---

### 3. Get Sessions for a Course

Returns all sessions for a course ordered by start time.

```
GET /api/courses/{courseId}/sessions
```

**Auth:** Any authenticated user  
**Path param:** `courseId`

**Response `200`**
```json
{
  "message": "5 sessions found",
  "data": [
    {
      "sessionId": 1,
      "title": "Java Basics - Intro & Setup",
      "venue": "Room 101",
      "startAt": "2026-12-07T04:30:00Z",
      "endAt": "2026-12-07T07:30:00Z",
      "capacity": 30,
      "status": "COMPLETED",
      "course": {
        "id": 1,
        "title": "Java Basics",
        "description": "Core Java for beginners",
        "trainingMode": "OFFLINE",
        "startDate": "2026-12-07",
        "endDate": "2026-12-11",
        "durationHours": 15.00,
        "status": "PUBLISHED",
        "progressStatus": "IN_PROGRESS",
        "trainer": { "id": 1, "name": "Ananya Sen", "email": "ananya@example.com" },
        "location": { "id": 1, "name": "Kolkata Training Centre", "city": "KOLKATA" }
      }
    }
  ]
}
```

**Message variations**

| Condition | Message |
|-----------|---------|
| Sessions found | `"5 sessions found"` |
| None | `"No sessions found for this course"` |

---

## Learner APIs

All endpoints require the authenticated user to have role `LEARNER`.  
Dev credentials — username: `rahul@example.com` / password: `rahul@example.com`

---

### 3. Enroll in a Course

```
POST /api/learner/courses/{courseId}/enroll
```

**Auth:** LEARNER role required  
**Path param:** `courseId`  
**Request body:** None

**Response `201 Created`**
```json
{
  "message": "You have successfully enrolled in the course",
  "data": {
    "enrollmentId": 1,
    "learnerId": 5,
    "courseId": 1,
    "enrolledAt": "2026-12-02T14:19:41.437855Z"
  }
}
```

**`data` field reference**

| Field | Type | Description |
|-------|------|-------------|
| `enrollmentId` | number | Enrollment record ID |
| `learnerId` | number | Learner user ID |
| `courseId` | number | Course ID |
| `enrolledAt` | ISO 8601 timestamp | Time of enrollment |

**Error responses**

| Status | Message |
|--------|---------|
| `401` | — |
| `403` | `"Only learners can enroll"` |
| `404` | `"Course not found or not available"` |
| `409` | `"Already enrolled in this course"` |

---

### 4. My Enrolled Courses

```
GET /api/learner/my-courses
```

**Auth:** LEARNER role required

**Response `200`**
```json
{
  "message": "You are enrolled in 2 courses",
  "data": [
    {
      "enrollmentId": 1,
      "enrolledAt": "2026-12-02T14:19:41.437855Z",
      "id": 1,
      "title": "Java Basics",
      "description": "Core Java for beginners",
      "trainingMode": "OFFLINE",
      "startDate": "2026-12-07",
      "endDate": "2026-12-11",
      "durationHours": 15.00,
      "status": "PUBLISHED",
      "progressStatus": "IN_PROGRESS",
      "trainer": { "id": 1, "name": "Ananya Sen", "email": "ananya@example.com" },
      "location": { "id": 1, "name": "Kolkata Training Centre", "city": "KOLKATA" }
    }
  ]
}
```

**Additional fields on top of Course Object**

| Field | Type | Description |
|-------|------|-------------|
| `enrollmentId` | number | Enrollment record ID |
| `enrolledAt` | ISO 8601 timestamp | When the learner enrolled |

**Message variations**

| Condition | Message |
|-----------|---------|
| Has enrollments | `"You are enrolled in 2 courses"` |
| None | `"You have not enrolled in any courses yet"` |

**Error responses**

| Status | Message |
|--------|---------|
| `401` | — |
| `403` | `"Only learners can view enrolled courses"` |

---

### 5. Learner Dashboard

```
GET /api/learner/dashboard
```

**Auth:** LEARNER role required

**Response `200`**
```json
{
  "message": "Dashboard loaded successfully",
  "data": {
    "totalRegisteredCourses": 2,
    "totalLearningHours": 25.00,
    "upcomingSessions": [
      {
        "sessionId": 2,
        "courseId": 1,
        "courseTitle": "Java Basics",
        "sessionTitle": "Java Basics - Day 2",
        "venue": "Room 101",
        "startAt": "2026-12-08T04:30:00Z",
        "endAt": "2026-12-08T07:30:00Z",
        "capacity": 30
      },
      {
        "sessionId": 12,
        "courseId": 6,
        "courseTitle": "React for Beginners",
        "sessionTitle": "React - State & Hooks",
        "venue": null,
        "startAt": "2026-12-09T05:30:00Z",
        "endAt": "2026-12-09T07:30:00Z",
        "capacity": 50
      }
    ]
  }
}
```

**`data` field reference**

| Field | Type | Description |
|-------|------|-------------|
| `totalRegisteredCourses` | number | Total courses enrolled in |
| `totalLearningHours` | decimal | Sum of `durationHours` across enrolled courses |
| `upcomingSessions` | array | Next 10 scheduled sessions (future start time) from enrolled courses |

**`upcomingSessions[]` fields**

| Field | Type | Description |
|-------|------|-------------|
| `sessionId` | number | Session ID |
| `courseId` | number | Parent course ID |
| `courseTitle` | string | Parent course title |
| `sessionTitle` | string | Session title |
| `venue` | string \| null | Room/venue — `null` for online |
| `startAt` | ISO 8601 timestamp | Session start (UTC) |
| `endAt` | ISO 8601 timestamp | Session end (UTC) |
| `capacity` | number | Max participants |

**Error responses**

| Status | Message |
|--------|---------|
| `401` | — |
| `403` | `"Only learners can view their dashboard"` |

---

### 6. My Upcoming Sessions

Returns all future `SCHEDULED` sessions from courses the learner is enrolled in, ordered by start time.

```
GET /api/learner/sessions/upcoming
```

**Auth:** LEARNER role required

**Response `200`**
```json
{
  "message": "You have 3 upcoming sessions",
  "data": [
    {
      "sessionId": 4,
      "title": "Java Basics - Exception Handling",
      "venue": "Room 101",
      "startAt": "2026-12-10T04:30:00Z",
      "endAt": "2026-12-10T07:30:00Z",
      "capacity": 30,
      "status": "SCHEDULED",
      "course": {
        "id": 1,
        "title": "Java Basics",
        "description": "Core Java for beginners",
        "trainingMode": "OFFLINE",
        "startDate": "2026-12-07",
        "endDate": "2026-12-11",
        "durationHours": 15.00,
        "status": "PUBLISHED",
        "progressStatus": "IN_PROGRESS",
        "trainer": { "id": 1, "name": "Ananya Sen", "email": "ananya@example.com" },
        "location": { "id": 1, "name": "Kolkata Training Centre", "city": "KOLKATA" }
      }
    },
    {
      "sessionId": 10,
      "title": "React - Routing & Forms",
      "venue": null,
      "startAt": "2026-12-11T05:30:00Z",
      "endAt": "2026-12-11T07:30:00Z",
      "capacity": 50,
      "status": "SCHEDULED",
      "course": {
        "id": 6,
        "title": "React for Beginners",
        "trainingMode": "ONLINE",
        "location": null
      }
    }
  ]
}
```

**Message variations**

| Condition | Message |
|-----------|---------|
| Has sessions | `"You have 3 upcoming sessions"` |
| None | `"No upcoming sessions"` |

**Error responses**

| Status | Message |
|--------|---------|
| `401` | — |
| `403` | `"Only learners can view sessions"` |

---

### 7. Get Session by ID

```
GET /api/learner/sessions/{sessionId}
```

**Auth:** Any authenticated user  
**Path param:** `sessionId`

**Response `200`**
```json
{
  "message": "Session fetched successfully",
  "data": {
    "sessionId": 4,
    "title": "Java Basics - Exception Handling",
    "venue": "Room 101",
    "startAt": "2026-12-10T04:30:00Z",
    "endAt": "2026-12-10T07:30:00Z",
    "capacity": 30,
    "status": "SCHEDULED",
    "course": {
      "id": 1,
      "title": "Java Basics",
      "description": "Core Java for beginners",
      "trainingMode": "OFFLINE",
      "startDate": "2026-12-07",
      "endDate": "2026-12-11",
      "durationHours": 15.00,
      "status": "PUBLISHED",
      "progressStatus": "IN_PROGRESS",
      "trainer": { "id": 1, "name": "Ananya Sen", "email": "ananya@example.com" },
      "location": { "id": 1, "name": "Kolkata Training Centre", "city": "KOLKATA" }
    }
  }
}
```

**Error responses**

| Status | Message |
|--------|---------|
| `404` | `"Session not found"` |

---

## Enum Reference

### Training Mode
| Value | Meaning |
|-------|---------|
| `ONLINE` | Virtual / remote |
| `OFFLINE` | In-person classroom |

### Course Status
| Value | Meaning |
|-------|---------|
| `DRAFT` | Not published |
| `PUBLISHED` | Active and enrollable |
| `ARCHIVED` | Closed |

### Course Progress
| Value | Meaning |
|-------|---------|
| `NOT_STARTED` | Not started yet |
| `IN_PROGRESS` | Currently running |
| `COMPLETED` | Finished |

### Session Status
| Value | Meaning |
|-------|---------|
| `SCHEDULED` | Upcoming |
| `ONGOING` | In progress |
| `COMPLETED` | Done |
| `CANCELLED` | Cancelled |

---

## Dev Test Users

| Role | Email | Password |
|------|-------|----------|
| LEARNER | rahul@example.com | rahul@example.com |
| LEARNER | sneha@example.com | sneha@example.com |
| LEARNER | amit@example.com | amit@example.com |
| LEARNER | pooja@example.com | pooja@example.com |
| LEARNER | nikhil@example.com | nikhil@example.com |
| LEARNER | divya@example.com | divya@example.com |
| TRAINER | ananya@example.com | ananya@example.com |
| TRAINER | arjun@example.com | arjun@example.com |
| TRAINER | priya@example.com | priya@example.com |
| TRAINER | karan@example.com | karan@example.com |

> Password = email is a dev-only placeholder.

---

## Notes

- All timestamps are UTC in ISO 8601 format.
- Dates (`startDate`, `endDate`) are `YYYY-MM-DD`.
- `location` is `null` for `ONLINE` courses/sessions.
- Dashboard `upcomingSessions` only shows `SCHEDULED` sessions with `start_at > NOW()`, max 10.
- Only `PUBLISHED` courses can be enrolled in — `DRAFT`/`ARCHIVED` return `404`.
