package com.lms.learner;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;

/**
 * Spring Data projection — enrolled course with full trainer and location details.
 */
public interface EnrolledCourseRow {
    Long getEnrollment_id();
    Instant getEnrolled_at();

    Long getCourse_id();
    String getTitle();
    String getDescription();
    String getTraining_mode();
    LocalDate getStart_date();
    LocalDate getEnd_date();
    BigDecimal getDuration_hours();
    String getStatus();
    String getProgress_status();

    // Trainer
    Long getTrainer_id();
    String getTrainer_name();
    String getTrainer_email();

    // Location (nullable for ONLINE courses)
    Long getLocation_id();
    String getLocation_name();
    String getCity_name();
}
