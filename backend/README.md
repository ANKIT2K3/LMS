# LMS backend

## Run locally

Use JDK 21 and PostgreSQL. The backend listens on port 8081 and defaults to `localhost:5432/lms_train`. Create the database only on a fresh install.

```powershell
createdb -h localhost -p 5432 -U postgres lms_train
$env:DB_PASSWORD = Read-Host 'PostgreSQL password' -MaskInput
.\mvnw.cmd spring-boot:run
```

Set `DB_URL` or `SPRING_DATASOURCE_URL` to select another database, `DB_USERNAME` to select a user, and `DB_PASSWORD` to set the password. Use `SPRING_PROFILES_ACTIVE=prod` for a database initialized without demo seeds. Use the same seed profile when reopening an existing database so Flyway can validate its history. Flyway applies migrations and Hibernate validates the resulting schema.

## Authentication

Authentication uses the Trainer database's existing `users` and `roles` tables. V9 adds nullable `users.password_hash` for BCrypt credentials.

Each account has one role. Registration creates a learner or trainer profile; it rejects an existing email rather than changing that user's role. Login verifies the password and assigned role and returns a Bearer token. All learner, enrollment, attendance, and feedback requests use the same `users.user_id`. Inactive profiles cannot authenticate or use existing tokens.

The dev seeder provisions passwords only for the known Flyway demo users whose hash is missing. The Trainer-based demo learner is `rahul@example.com`, and the demo trainer is `ananya@example.com`. Each uses its email address as the password. Existing hashes are preserved. Production profiles without credentials need administrator provisioning.

## Trainer migration history

The original Trainer migrations and seeds live under [db/trainer](src/main/resources/db/trainer). Develop adds two separate migrations after the Trainer baseline.

| Version | Content |
| --- | --- |
| V1–V3 | Base LMS schema, reference roles, and enrollments |
| V4 (dev) | Base demo profiles, cohorts, and sessions |
| V5 | Enrollment progress and course content |
| V6 (dev) | Trainer demo content and assignments |
| V8 | Session feedback |
| V9 | Password hashes and the session meeting URL column, where missing |
| V10 | Shared attendance table and indexes |

Start Develop against an existing Trainer database to apply the pending migrations in place.

### Earlier Develop databases

Databases initialized by Develop before the Trainer baseline have a separate Flyway history. Use the original migration root to reopen one of those databases. Keep its original seed profile.

```powershell
$env:DB_URL = 'jdbc:postgresql://localhost:5432/lms_db'
$env:DB_MIGRATIONS_ROOT = 'db'
```

Moving records between these histories requires a separate data migration.

## APIs and checks

`POST /api/auth/register` and `POST /api/auth/login` accept `LEARNER` or `TRAINER`. Password reset is not implemented. See [API docs](API_DOCS.md) for learner endpoints. `GET /api/health` is public and returns the shared response envelope with `data: "UP"`.

Run `./mvnw.cmd test` against a disposable development database configured through the same environment variables. Integration tests exercise registration, login, enrollment ownership, role restrictions, inactive users, and invalid tokens; they create test users and enrollments.
