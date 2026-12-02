package com.lms.learner;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class LearnerDashboardService {

    private final EnrollmentRepository enrollments;

    public LearnerDashboardService(EnrollmentRepository enrollments) {
        this.enrollments = enrollments;
    }

    @Transactional(readOnly = true)
    public DashboardSummary getDashboard(Long learnerId) {

        long totalRegisteredCourses = enrollments.countByLearnerId(learnerId);
        BigDecimal totalLearningHours = enrollments.sumDurationHoursByLearnerId(learnerId);

        List<UpcomingSession> upcomingSessions = enrollments
                .findUpcomingSessionsByLearnerId(learnerId)
                .stream()
                .map(row -> new UpcomingSession(
                        row.getSession_id(),
                        row.getCourse_id(),
                        row.getCourse_title(),
                        row.getSession_title(),
                        row.getVenue(),
                        row.getStart_at(),
                        row.getEnd_at(),
                        row.getCapacity()))
                .toList();

        return new DashboardSummary(totalRegisteredCourses, totalLearningHours, upcomingSessions);
    }

    public record UpcomingSession(
            Long sessionId,
            Long courseId,
            String courseTitle,
            String sessionTitle,
            String venue,
            Instant startAt,
            Instant endAt,
            Integer capacity) {
    }

    public record DashboardSummary(
            long totalRegisteredCourses,
            BigDecimal totalLearningHours,
            List<UpcomingSession> upcomingSessions) {
    }
}
