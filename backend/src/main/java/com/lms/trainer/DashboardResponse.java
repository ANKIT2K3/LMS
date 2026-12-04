package com.lms.trainer;

import com.lms.session.SessionResponse;
import java.util.List;

public record DashboardResponse(CourseSummary courses, LearnerSummary learners,
                                List<CourseProgress> courseProgress, List<SessionResponse> upcomingSessions) {

    public record CourseSummary(long total, long draft, long published, long archived) {
    }

    /** completionRate is the percentage (0-100) of all assignments that are COMPLETED. */
    public record LearnerSummary(long distinctLearners, long totalAssignments, long notStarted, long inProgress,
                                 long completed, double completionRate) {
    }

    public record CourseProgress(Long courseId, String title, long assigned, long notStarted, long inProgress,
                                 long completed) {
    }
}
