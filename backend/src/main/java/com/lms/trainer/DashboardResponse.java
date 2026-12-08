package com.lms.trainer;

import java.util.List;

import com.lms.session.SessionResponse;

public record DashboardResponse(CourseSummary courses, EventSummary events, LearnerSummary learners,
                                List<CourseProgress> courseProgress, List<CourseProgress> eventProgress,
                                List<SessionResponse> upcomingSessions) {

    public record CourseSummary(long total, long draft, long published, long archived) {
    }

    public record EventSummary(long total, long scheduled, long ongoing, long completed, long cancelled) {
    }

    /** completionRate is the percentage (0-100) of all enrollments (cohort + event) that are COMPLETED. */
    public record LearnerSummary(long distinctLearners, long totalAssignments, long notStarted, long inProgress,
                                 long completed, double completionRate) {
    }

    /** For event rows, courseId holds the event (session) id. */
    public record CourseProgress(Long courseId, String title, long assigned, long notStarted, long inProgress,
                                 long completed) {
    }
}
