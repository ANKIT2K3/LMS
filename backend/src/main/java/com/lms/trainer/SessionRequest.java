package com.lms.trainer;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.OffsetDateTime;

/**
 * An offline class. startAt/endAt are ISO-8601 with offset, e.g. 2026-12-14T10:00:00+05:30.
 * venue defaults to the course's location name; title defaults to the course title.
 */
public record SessionRequest(
        @Size(max = 200) String title,
        @Size(max = 150) String venue,
        @NotNull OffsetDateTime startAt,
        @NotNull OffsetDateTime endAt,
        @Min(1) Integer capacity) {
}
