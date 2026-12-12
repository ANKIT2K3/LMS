# LMS backend

## Run locally

Use JDK 21 and PostgreSQL. The backend listens on port 8081 and defaults to `localhost:5432/lms_db`.

```powershell
createdb -h localhost -p 5432 -U postgres lms_db
$env:DB_PASSWORD = Read-Host 'PostgreSQL password' -MaskInput
.\mvnw.cmd spring-boot:run
```

Set `DB_URL` (a JDBC URL) or `SPRING_DATASOURCE_URL` to select another database, and `DB_USERNAME` for another user. Use `SPRING_PROFILES_ACTIVE=prod` to omit demo data. Flyway owns the schema; Hibernate validates it without creating tables.

## Learner schema and authentication

The Learner branch is the database source of truth. Authentication uses the existing `users` table (`user_id`, `full_name`, `email`, `role_id`, `is_active`) and the existing `roles` table. The only credential extension is nullable `users.password_hash`, added by V8 and populated with BCrypt hashes. No `user_table` or `user_roles` tables are created or used.

Each account has one role. Registration creates a learner or trainer profile; it rejects an existing email rather than changing that user's role. Login verifies the password and assigned role and returns a Bearer token. All learner, enrollment, attendance, and feedback requests use the same `users.user_id`. Inactive profiles cannot authenticate or use existing tokens.

The dev seeder provisions passwords only for the known Flyway demo users whose hash is missing. Passwords equal their email addresses, for example `sohel@example.com` (learner) and `ananya@example.com` (trainer). Existing hashes are preserved. Production profiles without credentials need administrator provisioning; public registration cannot claim them.

## Migrations

- V1: Learner roles, locations, users, courses, supporting trainers, sessions, and materials.
- V2: Admin, trainer, and learner role reference data.
- V3: Cohort and event enrollments.
- V4 (dev): Learner demo locations, users, cohorts, and sessions.
- V5: Attendance.
- V6: Session feedback.
- V7 (dev): Missing session materials.
- V8: Password hashes on existing users.

Historical Learner migrations are unchanged. A database initialized from the older starter schema is not interchangeable with the Learner schema; use a separate database or an explicit data migration. Do not erase Flyway history to suppress checksum errors. Legacy auth tables from other branches are not automatically dropped or imported.

## APIs and checks

`POST /api/auth/register` and `POST /api/auth/login` accept `LEARNER` or `TRAINER`. Password reset is not implemented. See [API docs](API_DOCS.md) for learner endpoints. `GET /api/health` is public and returns the shared response envelope with `data: "UP"`.

Run `./mvnw.cmd test` against a disposable development database configured through the same environment variables. Integration tests exercise registration, login, enrollment ownership, role restrictions, inactive users, and invalid tokens; they create test users and enrollments.
