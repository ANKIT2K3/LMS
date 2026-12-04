package com.lms.enrollment;

import java.time.Instant;

public record EnrollmentResponse(Long enrollmentId, Long courseId, String courseTitle, Long learnerId,
                                 String learnerName, String learnerEmail, String progressStatus,
                                 Instant assignedAt, Instant completedAt) {
    public static EnrollmentResponse from(Enrollment e) {
        return new EnrollmentResponse(e.getId(), e.getCourse().getId(), e.getCourse().getTitle(),
                e.getLearner().getId(), e.getLearner().getFullName(), e.getLearner().getEmail(),
                e.getProgressStatus().getCode(), e.getAssignedAt(), e.getCompletedAt());
    }
}
