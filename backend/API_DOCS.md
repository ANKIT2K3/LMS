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

## Public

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

## Learner APIs

All endpoints require the authenticated user to have role `LEARNER`.  
Dev credentials — username: `rahul@example.com` / password: `rahul@example.com`

---

### 1. List All Courses

Browse all courses.

```
GET /api/all-courses
```

**Auth:** Any authenticated user

**Response `200`**
```json
{
  "message": "Showing 8 available courses",
  "data": [
    {
      "id": 1,
      "title": "Java Basics",
      "description": "Core Java for beginners",
      "trainingMode": "OFFLINE",
      "startDate": "2026-12-07",
      "endDate": "2026-12-11",
      "durationHours": 15.00,
      "status": "PUBLISHED",
      "progressStatus": "IN_PROGRESS"
    },
    {
      "id": 6,
      "title": "React for Beginners",
      "description": "Build UIs with React and hooks",
      "trainingMode": "ONLINE",
      "startDate": "2026-12-08",
      "endDate": "2026-12-12",
      "durationHours": 10.00,
      "status": "PUBLISHED",
      "progressStatus": "IN_PROGRESS"
    }
  ]
}
```

**Message variations**

| Condition | Message |
|-----------|---------|
| Courses found | `"Showing 10 courses"` |
| No courses | `"No courses are available at the moment"` |

**`data[]` field reference**

| Field | Type | Description |
|-------|------|-------------|
| `id` | number | Course ID |
| `title` | string | Course title |
| `description` | string | Course description |
| `trainingMode` | `ONLINE` \| `OFFLINE` | Delivery mode |
| `startDate` | date | Course start date |
| `endDate` | date | Course end date |
| `durationHours` | decimal | Total hours for the course |
| `status` | `DRAFT` \| `PUBLISHED` \| `ARCHIVED` | Current course status |
| `progressStatus` | `NOT_STARTED` \| `IN_PROGRESS` \| `COMPLETED` | Course progress |

> All courses are returned regardless of status. The learner can see `DRAFT`, `PUBLISHED`, and `ARCHIVED` courses. Only `PUBLISHED` courses can be enrolled in.

---

### 2. Enroll in a Course

Register the authenticated learner into a course.

```
POST /api/learner/courses/{courseId}/enroll
```

**Auth:** LEARNER role required  
**Path param:** `courseId` — ID of the course to enroll in  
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
| `enrollmentId` | number | Unique enrollment record ID |
| `learnerId` | number | ID of the learner |
| `courseId` | number | ID of the enrolled course |
| `enrolledAt` | ISO 8601 timestamp | Exact time of enrollment |

**Error responses**

| Status | Message |
|--------|---------|
| `401` | — |
| `403` | `"Only learners can enroll"` |
| `404` | `"Course not found or not available"` |
| `409` | `"Already enrolled in this course"` |

---

### 3. My Enrolled Courses

Returns full details of every course the learner has enrolled in.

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
      "courseId": 1,
      "title": "Java Basics",
      "description": "Core Java for beginners",
      "trainingMode": "OFFLINE",
      "startDate": "2026-12-07",
      "endDate": "2026-12-11",
      "durationHours": 15.00,
      "status": "PUBLISHED",
      "progressStatus": "IN_PROGRESS"
    },
    {
      "enrollmentId": 2,
      "enrolledAt": "2026-12-02T15:00:00.000000Z",
      "courseId": 6,
      "title": "React for Beginners",
      "description": "Build UIs with React and hooks",
      "trainingMode": "ONLINE",
      "startDate": "2026-12-08",
      "endDate": "2026-12-12",
      "durationHours": 10.00,
      "status": "PUBLISHED",
      "progressStatus": "IN_PROGRESS"
    }
  ]
}
```

**Message variations**

| Condition | Message |
|-----------|---------|
| Enrolled in courses | `"You are enrolled in 2 courses"` |
| No enrollments | `"You have not enrolled in any courses yet"` |

**`data[]` field reference**

| Field | Type | Description |
|-------|------|-------------|
| `enrollmentId` | number | Unique enrollment record ID |
| `enrolledAt` | ISO 8601 timestamp | When the learner enrolled |
| `courseId` | number | Course ID |
| `title` | string | Course title |
| `description` | string | Course description |
| `trainingMode` | `ONLINE` \| `OFFLINE` | Delivery mode |
| `startDate` | date | Course start date |
| `endDate` | date | Course end date |
| `durationHours` | decimal | Total hours for the course |
| `status` | `DRAFT` \| `PUBLISHED` \| `ARCHIVED` | Current course status |
| `progressStatus` | `NOT_STARTED` \| `IN_PROGRESS` \| `COMPLETED` | Course progress |

**Error responses**

| Status | Message |
|--------|---------|
| `401` | — |
| `403` | `"Only learners can view enrolled courses"` |

---

### 4. Learner Dashboard

Returns a stats summary and upcoming sessions for the learner.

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
| `totalRegisteredCourses` | number | Total courses the learner has ever enrolled in |
| `totalLearningHours` | decimal | Sum of `durationHours` across all enrolled courses |
| `upcomingSessions` | array | Next 10 scheduled sessions (future `start_at`) from enrolled courses, ordered by start time |

**`upcomingSessions[]` field reference**

| Field | Type | Description |
|-------|------|-------------|
| `sessionId` | number | Session ID |
| `courseId` | number | Parent course ID |
| `courseTitle` | string | Parent course title |
| `sessionTitle` | string | Session title |
| `venue` | string \| null | Room/venue name — `null` for online sessions |
| `startAt` | ISO 8601 timestamp | Session start (UTC) |
| `endAt` | ISO 8601 timestamp | Session end (UTC) |
| `capacity` | number | Max participants |

**Error responses**

| Status | Message |
|--------|---------|
| `401` | — |
| `403` | `"Only learners can view their dashboard"` |

---

## Enum Values Reference

### Training Mode
| Value | Meaning |
|-------|---------|
| `ONLINE` | Virtual / remote session |
| `OFFLINE` | In-person classroom |

### Course Status
| Value | Meaning |
|-------|---------|
| `DRAFT` | Not yet published — not visible in catalog |
| `PUBLISHED` | Active and enrollable |
| `ARCHIVED` | Closed — no new enrollments |

### Course Progress Status
| Value | Meaning |
|-------|---------|
| `NOT_STARTED` | Course hasn't begun |
| `IN_PROGRESS` | Currently running |
| `COMPLETED` | Course finished |

### Session Status
| Value | Meaning |
|-------|---------|
| `SCHEDULED` | Upcoming |
| `ONGOING` | Currently in session |
| `COMPLETED` | Done |
| `CANCELLED` | Cancelled |

---

## Dev Test Users

| Role | Email | Password |
|------|-------|----------|
| LEARNER | rahul@example.com | rahul@example.com |
| LEARNER | sneha@example.com | sneha@example.com |
| LEARNER | amit@example.com | amit@example.com |
| TRAINER | ananya@example.com | ananya@example.com |
| TRAINER | arjun@example.com | arjun@example.com |

> Password = email is a dev-only placeholder. Real authentication will replace this.

---

## Notes

- All timestamps are returned in **UTC (ISO 8601)** format.
- Dates (`startDate`, `endDate`) are returned as `YYYY-MM-DD`.
- The `venue` field is `null` for `ONLINE` sessions.
- Dashboard `upcomingSessions` only includes sessions with `status = SCHEDULED` and `start_at > NOW()`.
