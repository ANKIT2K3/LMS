package com.lms.course;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;

/** JSON shape returned to both the trainer and learner frontends. */
public record CourseResponse(
        Long id,
        String title,
        String description,
        String trainingMode,
        String status,
        String progressStatus,
        TrainerInfo trainer,
        LocationInfo location,
        LocalDate startDate,
        LocalDate endDate,
        BigDecimal durationHours,
        Integer capacity,
        Instant createdAt,
        Instant updatedAt) {

    public record TrainerInfo(Long id, String name) {
    }

    public record LocationInfo(Long id, String name, String address, String city) {
    }

    /** Call inside a transaction (or with the associations already fetched). */
    public static CourseResponse from(Course c) {
        var location = c.getLocation() == null ? null
                : new LocationInfo(c.getLocation().getId(), c.getLocation().getName(),
                        c.getLocation().getAddress(), c.getLocation().getCityName());
        return new CourseResponse(c.getId(), c.getTitle(), c.getDescription(),
                c.getTrainingMode().name(), c.getStatus().name(), c.getProgressStatus().name(),
                new TrainerInfo(c.getTrainer().getId(), c.getTrainer().getFullName()),
                location, c.getStartDate(), c.getEndDate(), c.getDurationHours(),
                c.getCapacity(), c.getCreatedAt(), c.getUpdatedAt());
    }
}
