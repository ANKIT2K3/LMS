package com.lms.trainer;

import com.lms.course.CourseStatus;
import com.lms.course.TrainingMode;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.LocalDate;

/**
 * Body for creating or updating a course.
 * locationId is required when trainingMode is OFFLINE and must be omitted for ONLINE.
 * status is only read on create (DRAFT by default); use the status endpoint afterwards.
 */
public record CourseRequest(
        @NotBlank @Size(max = 200) String title,
        @Size(max = 5000) String description,
        @NotNull TrainingMode trainingMode,
        Long locationId,
        LocalDate startDate,
        LocalDate endDate,
        @DecimalMin("0.0") @Digits(integer = 4, fraction = 2) BigDecimal durationHours,
        @Positive Integer capacity,
        CourseStatus status) {
}
