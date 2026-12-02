package com.lms.learner;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;

/**
 * Spring Data projection — maps the native SQL result from EnrollmentRepository.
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
}
