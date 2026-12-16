package com.lms.learner;

import java.time.Instant;

/**
 * Spring Data projection — upcoming sessions for the learner dashboard.
 *
 * course_id is nullable: null when the session is standalone (no cohort).
 * course_title falls back to the session title for standalone sessions.
 */
public interface UpcomingSessionRow {
    Long    getSession_id();
    Long    getCourse_id();      // null for standalone sessions
    String  getCourse_title();   // cohort title or session title for standalone
    String  getSession_title();
    String  getVenue();
    Instant getStart_at();
    Instant getEnd_at();
    Integer getCapacity();
}
