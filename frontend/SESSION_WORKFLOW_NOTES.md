# Trainer session workflow – notes

Routes: `/trainer/sessions/:sessionId`, `/check-in`, `/completion`, `/materials`, `/report` (summary).

- Every page loads the session from `GET /trainer/sessions/{id}`, so past sessions and events open too.
- Session detail offers Start, Mark completed and Cancel (reason required) according to the session status,
  plus Edit and Delete for scheduled cohort sessions. Events can be started, completed and cancelled but not edited.
- Check-in and completion update each learner's progress record (`PATCH /trainer/enrollments/{id}/progress`).
  There is no separate attendance table: check-in means "In progress", completion means "Completed".
- Events show an "assign learners" panel on the detail page; cohort sessions show the cohort's roster
  (learners are assigned from the My cohorts page).
- Materials are links stored per session (`/trainer/sessions/{id}/contents`).
