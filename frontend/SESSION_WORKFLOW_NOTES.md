# Trainer session workflow – notes

Routes: `/trainer/sessions/:sessionId`, `/check-in`, `/completion`, `/materials`, `/report` (summary).

- Every page loads the session from `GET /trainer/sessions/{id}`, so past sessions and events open too.
- Session detail offers Start, Mark completed and Cancel (reason required) according to the session status,
  plus Edit and Delete for scheduled cohort sessions. Events can be edited, deleted (while scheduled and without learners), started, completed and cancelled.
- Check-in and completion update each learner's progress record (`PATCH /trainer/enrollments/{id}/progress`).
  There is no separate attendance table: check-in means "In progress", completion means "Completed".
- Events show an "assign learners" panel on the detail page; cohort sessions show the cohort's roster
  (learners are assigned from the My cohorts page).
- Materials are links stored per session (`/trainer/sessions/{id}/materials`) with a type (Document, Slides, Video, Link) and an order.
- A session inside a cohort uses the cohort's mode; the create and edit forms show it read-only. Standalone events pick their own mode.
- Trainers can create standalone events: leave the cohort empty in the create-session form.
- The Feedback page (`/trainer/feedback`) shows anonymous ratings and comments; learners give feedback from `/learner/feedback`.

## Navigation

- The menu has five items: Dashboard, My sessions, My cohorts, Learner progress and Feedback.
- Each cohort opens on its own page, `/trainer/cohorts/:cohortId` (details, progress, sessions, learning content, learners).
- Past sessions are reached from the Past sessions button on My sessions (`/trainer/sessions/past`). The old `/trainer/history` address redirects there.
- My profile (`/trainer/profile`) is no longer in the menu; click the user block at the bottom of the sidebar to open it.
