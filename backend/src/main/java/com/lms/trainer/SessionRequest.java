package com.lms.trainer;

import java.math.BigDecimal;
import java.time.OffsetDateTime;

import com.lms.course.TrainingMode;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/**
 * A cohort session. startAt/endAt are ISO-8601 with offset, e.g. 2026-12-14T10:00:00+05:30.
 * Defaults: title, trainingMode and locationId come from the cohort; venue from the location name;
 * durationHours from end - start. locationId is required for OFFLINE and forbidden for ONLINE.
 */
public record SessionRequest(
        @Size(max = 200) String title,
        @Size(max = 5000) String description,
        TrainingMode trainingMode,
        Long locationId,
        @Size(max = 150) String venue,
        @NotNull OffsetDateTime startAt,
        @NotNull OffsetDateTime endAt,
        @Min(1) Integer capacity,
        @DecimalMin("0.0") @Digits(integer = 4, fraction = 2) BigDecimal durationHours) {
}
