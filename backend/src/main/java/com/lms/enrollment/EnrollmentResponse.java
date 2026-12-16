package com.lms.enrollment;

import com.lms.learner.Enrollment;
import java.time.Instant;

public record EnrollmentResponse(Long enrollmentId, String type, Long courseId, String courseTitle,
                                 Long sessionId, String sessionTitle, Long learnerId, String learnerName,
                                 String learnerEmail, String progressStatus, Instant assignedAt,
                                 Instant completedAt) {
    public static EnrollmentResponse from(Enrollment e) {
        var c = e.getCourse();
        var s = e.getSession();
        return new EnrollmentResponse(e.getId(), c != null ? "COHORT" : "EVENT",
                c == null ? null : c.getId(), c == null ? null : c.getTitle(),
                s == null ? null : s.getId(), s == null ? null : s.getTitle(),
                e.getLearner().getId(), e.getLearner().getFullName(), e.getLearner().getEmail(),
                e.getProgressStatus().name(), e.getEnrolledAt(), e.getCompletedAt());
    }
}
