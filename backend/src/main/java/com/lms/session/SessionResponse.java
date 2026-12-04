package com.lms.session;

import java.time.Instant;

public record SessionResponse(Long id, Long courseId, String courseTitle, String title, String venue,
                              Instant startAt, Instant endAt, Integer capacity, String status,
                              String cancelReason) {
    public static SessionResponse from(TrainingSession s) {
        return new SessionResponse(s.getId(), s.getCourse().getId(), s.getCourse().getTitle(), s.getTitle(),
                s.getVenue(), s.getStartAt(), s.getEndAt(), s.getCapacity(), s.getStatus().getCode(),
                s.getCancelReason());
    }
}
