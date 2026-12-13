# LMS backend

## Java packages

All packages live under `src/main/java/com/lms/` and run in one Spring Boot application.

| Package | Starter code and ownership |
| --- | --- |
| [`auth`](src/main/java/com/lms/auth) | The Auth team owns account lookup, login, registration, and password reset. `UserAccountRepository` loads the account and its role by email. |
| [`trainer`](src/main/java/com/lms/trainer) | The Trainer team owns delivery workflows. `TrainerSessionService` lists sessions assigned to a trainer. |
| [`learner`](src/main/java/com/lms/learner) | The Learner team owns learning workflows. `LearnerCatalogService` lists published courses. |
| [`course`](src/main/java/com/lms/course) | Shared course read model and repository. |
| [`session`](src/main/java/com/lms/session) | Shared training session read model and repository. |

The starter services are ready to call from Java. Each team can add its controllers and response objects in its own package. When connecting the Trainer service to HTTP, pass the signed-in trainer's account ID from the authenticated principal and enforce access on the server. Extend the read models and repositories as write workflows are added.

## Shared login

Use the existing frontend `/auth/login` page for both roles. The Auth team can implement a single `POST /api/auth/login` endpoint in `com.lms.auth`. After verifying the user's identity, use the role from the account record to direct the frontend to the Trainer or Learner dashboard. The backend schema currently stores profiles and roles. Credential verification still needs the chosen identity provider or a credential-storage migration.

## Database setup

The backend uses Flyway to create the PostgreSQL schema and load reference data at startup. It connects to `localhost:5433/lms_db` by default. Use `SPRING_DATASOURCE_URL` to point it at another PostgreSQL database, and set `DB_USERNAME` if your database user differs from `postgres`.

1. Create an empty database owned by the application user. With the default local settings, run `createdb -h localhost -p 5433 -U postgres lms_db`.
2. Set `DB_PASSWORD` in your environment to that user's PostgreSQL password when starting Maven directly; the local Windows launcher sets it for you.
3. From the `backend` directory, run `.\run-local.bat` in Command Prompt or PowerShell to set the local database password, request administrator permission, stop any process listening on port 8081, and start the app. This force-stops any service using that port. Alternatively, run `.\mvnw.cmd spring-boot:run` in PowerShell or `./mvnw spring-boot:run` in a Unix shell.

## Health check

Open [the backend root](http://localhost:8081/) to confirm the backend is reachable. It returns HTTP `200` with `{"message":"Backend is reachable","data":"UP"}`.

Send an unauthenticated `GET /api/health` to check that Spring Boot is responding. The endpoint returns HTTP `200` with `{"status":"UP"}` and checks HTTP availability. [Local health endpoint](http://localhost:8081/api/health)

## Migrations

- `V1` creates `roles`, `locations`, `lookup_types`, `lookups`, `users`, `courses`, `course_supporting_trainers`, and `sessions`. PostgreSQL checks lookup categories, course locations, session statuses, and session trainer assignments.
- `V2` seeds the three starter roles (`ADMIN`, `TRAINER`, and `LEARNER`), the six lookup categories, and the 12 defined lookup values. The department and designation categories are ready for approved values.
- `V3` runs with the default `dev` profile and seeds the Kolkata Training Centre, three sample users, the Java Basics course, a supporting trainer, and two sessions.

Use a separate database for each environment. Set `SPRING_PROFILES_ACTIVE=prod` for a production database so it receives the schema and reference data. To start a fresh development database with reference data only, set `SPRING_FLYWAY_LOCATIONS=classpath:db/migration` before its first startup.
