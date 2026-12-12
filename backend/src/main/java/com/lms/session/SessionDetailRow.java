package com.lms.session;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;

/**
 * Native query projection — full session details.
 *
 * Sessions are now first-class entities and carry their own trainer, location,
 * training_mode and duration. The cohort (course) fields are nullable because
 * a session may exist independently without belonging to a cohort.
 */
public interface SessionDetailRow {

    // ── Core session fields ───────────────────────────────────────────────────
    Long    getSession_id();
    String  getSession_title();
    String  getSession_description();
    String  getVenue();
    String  getMeeting_url();
    Instant getStart_at();
    Instant getEnd_at();
    Integer getCapacity();
    String  getSession_status();
    String  getSession_training_mode();
    String  getSession_progress_status();
    BigDecimal getSession_duration_hours();

    // ── Session-level trainer ─────────────────────────────────────────────────
    Long   getTrainer_id();
    String getTrainer_name();
    String getTrainer_email();

    // ── Session-level location (nullable for future online sessions) ──────────
    Long   getLocation_id();
    String getLocation_name();
    String getCity_name();

    // ── Cohort (course) — nullable: null when session is standalone ───────────
    Long       getCohort_id();
    String     getCohort_title();
    String     getCohort_description();
    LocalDate  getCohort_start_date();
    LocalDate  getCohort_end_date();
    BigDecimal getCohort_duration_hours();
    String     getCohort_status();
    String     getCohort_progress_status();
}
