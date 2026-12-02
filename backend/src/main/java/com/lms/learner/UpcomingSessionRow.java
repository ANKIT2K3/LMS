package com.lms.learner;

import java.time.Instant;

/**
 * Spring Data projection — upcoming sessions for courses the learner is enrolled in.
 */
public interface UpcomingSessionRow {
    Long getSession_id();
    Long getCourse_id();
    String getCourse_title();
    String getSession_title();
    String getVenue();
    Instant getStart_at();
    Instant getEnd_at();
    Integer getCapacity();
}
