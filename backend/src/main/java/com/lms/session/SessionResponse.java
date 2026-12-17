package com.lms.session;

import java.math.BigDecimal;
import java.time.Instant;

import com.lms.course.CourseResponse.LocationInfo;

public record SessionResponse(Long id, String type, Long courseId, String courseTitle, String title,
                              String description, String trainingMode, String venue, String meetingLink,
                              LocationInfo location, Instant startAt, Instant endAt, Integer capacity,
                              BigDecimal durationHours, String progressStatus, String status, String cancelReason) {

    public static SessionResponse from(TrainingSession s) {
        var c = s.getCourse();
        var l = s.getLocation();
        var location = l == null ? null : new LocationInfo(l.getId(), l.getName(), l.getAddress(), l.getCityName());
        return new SessionResponse(s.getId(), c == null ? "EVENT" : "COHORT_SESSION",
                c == null ? null : c.getId(), c == null ? null : c.getTitle(),
                s.getTitle(), s.getDescription(), s.getTrainingMode().name(), s.getVenue(), s.getMeetingLink(),
                location, s.getStartAt(), s.getEndAt(), c == null ? s.getCapacity() : c.getCapacity(), s.getDurationHours(),
                s.getProgressStatus().name(), s.getStatus().name(), s.getCancelReason());
    }
}
