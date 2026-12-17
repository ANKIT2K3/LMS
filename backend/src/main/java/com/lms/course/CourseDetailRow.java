package com.lms.course;

import java.math.BigDecimal;
import java.time.LocalDate;

/**
 * Native query projection returning full course details
 * including trainer and location.
 */
public interface CourseDetailRow {
    Long getCourse_id();
    String getTitle();
    String getDescription();
    String getTraining_mode();
    LocalDate getStart_date();
    LocalDate getEnd_date();
    BigDecimal getDuration_hours();
    String getStatus();
    String getProgress_status();
    Integer getCapacity();
    long getConfirmed_registrations();

    // Trainer
    Long getTrainer_id();
    String getTrainer_name();
    String getTrainer_email();

    // Location (nullable for ONLINE courses)
    Long getLocation_id();
    String getLocation_name();
    String getCity_name();
}
