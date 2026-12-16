package com.lms.trainer;

import java.math.BigDecimal;
import java.time.OffsetDateTime;

import com.lms.course.TrainingMode;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/**
 * A cohort session. startAt is ISO-8601 with offset (2027-02-02T10:00:00+05:30).
 * Send endAt OR durationMinutes. ONLINE needs meetingLink; OFFLINE needs venue.
 */
public record SessionRequest(
        @Size(max = 200) String title,
        @Size(max = 5000) String description,
        TrainingMode trainingMode,
        Long locationId,
        @Size(max = 150) String venue,
        @Size(max = 1000) @Pattern(regexp = "^$|^https?://\\S+$", message = "must be an http(s) URL") String meetingLink,
        @NotNull OffsetDateTime startAt,
        OffsetDateTime endAt,
        @Min(1) Integer durationMinutes,
        @Min(1) Integer capacity,
        @DecimalMin("0.0") @Digits(integer = 4, fraction = 2) BigDecimal durationHours) {
}
