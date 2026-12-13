# Dev Seed Data — LMS

All data inserted by `V4__seed_lms_demo_data.sql` when running in the `dev` profile.

---

## Locations

| # | Name | City |
|---|---|---|
| 1 | Kolkata Training Centre | KOLKATA |
| 2 | Mumbai Learning Hub | MUMBAI |
| 3 | Delhi Tech Campus | DELHI |

---

## Users

### Trainers

| Code | Name | Email | Location |
|---|---|---|---|
| TRN-001 | Ananya Sen | ananya@example.com | Kolkata |
| TRN-002 | Arjun Roy | arjun@example.com | Mumbai |
| TRN-003 | Priya Sharma | priya@example.com | Delhi |
| TRN-004 | Karan Mehta | karan@example.com | Mumbai |

### Learners

| Code | Name | Email | Location |
|---|---|---|---|
| EMP-101 | Sohel Datta | sohel@example.com | Kolkata |
| EMP-102 | Sneha Patil | sneha@example.com | Mumbai |
| EMP-103 | Amit Verma | amit@example.com | Delhi |
| EMP-104 | Pooja Ghosh | pooja@example.com | Kolkata |
| EMP-105 | Nikhil Joshi | nikhil@example.com | Mumbai |
| EMP-106 | Divya Nair | divya@example.com | Delhi |

> **Auth (Basic Auth for testing):** username = email, password = email  
> e.g. username `sohel@example.com` / password `sohel@example.com`

---

## Courses (all PUBLISHED)

### Offline Courses

| ID | Title | Trainer | Location | Dates | Hours | Progress |
|---|---|---|---|---|---|---|
| 1 | Java Basics | Ananya Sen | Kolkata | Dec 7–11, 2026 | 15 | IN_PROGRESS |
| 2 | Spring Boot Fundamentals | Arjun Roy | Mumbai | Dec 14–18, 2026 | 20 | NOT_STARTED |
| 3 | Database Design | Priya Sharma | Delhi | Dec 21–24, 2026 | 12 | NOT_STARTED |
| 4 | Docker & Kubernetes | Ananya Sen | Kolkata | Jan 5–9, 2027 | 18 | NOT_STARTED |
| 5 | Agile & Scrum Workshop | Karan Mehta | Mumbai | Dec 28–29, 2026 | 8 | NOT_STARTED |

### Online Courses

| ID | Title | Trainer | Dates | Hours | Progress |
|---|---|---|---|---|---|
| 6 | React for Beginners | Arjun Roy | Dec 8–12, 2026 | 10 | IN_PROGRESS |
| 7 | Python Data Analysis | Priya Sharma | Dec 15–19, 2026 | 15 | NOT_STARTED |
| 8 | Git & GitHub Essentials | Ananya Sen | Dec 10–11, 2026 | 6 | IN_PROGRESS |
| 9 | AWS Cloud Practitioner | Karan Mehta | Jan 12–16, 2027 | 20 | NOT_STARTED |
| 10 | TypeScript Deep Dive | Arjun Roy | Dec 22–26, 2026 | 12 | NOT_STARTED |

> All 10 courses are `PUBLISHED` — any can be enrolled in.

---

## Sessions (2 per course = 20 total)

| Course | Session Title | Mode | Date & Time (IST) | Capacity | Status |
|---|---|---|---|---|---|
| 1 | Java Basics - Day 1 | Offline / Room 101 | Dec 7, 10:00–13:00 | 30 | COMPLETED |
| 1 | Java Basics - Day 2 | Offline / Room 101 | Dec 8, 10:00–13:00 | 30 | SCHEDULED |
| 2 | Spring Boot - Day 1 | Offline / Lab A | Dec 14, 09:30–12:30 | 25 | SCHEDULED |
| 2 | Spring Boot - Day 2 | Offline / Lab A | Dec 15, 09:30–12:30 | 25 | SCHEDULED |
| 3 | DB Design - Session 1 | Offline / Conf Room B | Dec 21, 10:00–13:00 | 20 | SCHEDULED |
| 3 | DB Design - Session 2 | Offline / Conf Room B | Dec 22, 10:00–13:00 | 20 | SCHEDULED |
| 4 | Docker Intro | Offline / Lab 2 | Jan 5, 10:00–13:00 | 20 | SCHEDULED |
| 4 | Kubernetes Basics | Offline / Lab 2 | Jan 6, 10:00–13:00 | 20 | SCHEDULED |
| 5 | Agile Workshop - Morning | Offline / Hall 3 | Dec 28, 09:00–13:00 | 40 | SCHEDULED |
| 5 | Agile Workshop - Afternoon | Offline / Hall 3 | Dec 28, 14:00–17:00 | 40 | SCHEDULED |
| 6 | React - Components & Props | Online | Dec 8, 11:00–13:00 | 50 | COMPLETED |
| 6 | React - State & Hooks | Online | Dec 9, 11:00–13:00 | 50 | SCHEDULED |
| 7 | Python - pandas Basics | Online | Dec 15, 10:00–12:00 | 60 | SCHEDULED |
| 7 | Python - Data Visualisation | Online | Dec 16, 10:00–12:00 | 60 | SCHEDULED |
| 8 | Git Workflow - Branching | Online | Dec 10, 15:00–17:00 | 50 | COMPLETED |
| 8 | Git Workflow - Pull Requests | Online | Dec 11, 15:00–17:00 | 50 | SCHEDULED |
| 9 | AWS - IAM & EC2 | Online | Jan 12, 10:00–12:00 | 80 | SCHEDULED |
| 9 | AWS - S3 & RDS | Online | Jan 13, 10:00–12:00 | 80 | SCHEDULED |
| 10 | TypeScript - Generics | Online | Dec 22, 11:00–13:00 | 50 | SCHEDULED |
| 10 | TypeScript - Decorators | Online | Dec 23, 11:00–13:00 | 50 | SCHEDULED |

---

## Quick Tests

### Enroll a learner
```
POST http://localhost:8081/api/learner/courses/1/enroll
Authorization: Basic Auth  sohel@example.com / sohel@example.com
```

### Get all courses
```
GET http://localhost:8081/api/all-courses
```

### Get course by ID
```
GET http://localhost:8081/api/courses/1
```

### My enrolled courses
```
GET http://localhost:8081/api/learner/my-courses
Authorization: Basic Auth  sohel@example.com / sohel@example.com
```

### Dashboard
```
GET http://localhost:8081/api/learner/dashboard
Authorization: Basic Auth  sohel@example.com / sohel@example.com
```

### Verify enrollments in DB
```sql
SELECT * FROM enrollments;
```
