package com.lms.session;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;

/**
 * Native query projection — full session + full course + trainer + location.
 */
public interface SessionDetailRow {
    // Session fields
    Long getSession_id();
    String getSession_title();
    String getVenue();
    Instant getStart_at();
    Instant getEnd_at();
    Integer getCapacity();
    String getSession_status();

    // Course fields (same as CourseDetailRow)
    Long getCourse_id();
    String getCourse_title();
    String getCourse_description();
    String getTraining_mode();
    LocalDate getCourse_start_date();
    LocalDate getCourse_end_date();
    BigDecimal getDuration_hours();
    String getCourse_status();
    String getProgress_status();

    // Trainer
    Long getTrainer_id();
    String getTrainer_name();
    String getTrainer_email();

    // Location (nullable for ONLINE)
    Long getLocation_id();
    String getLocation_name();
    String getCity_name();
}
