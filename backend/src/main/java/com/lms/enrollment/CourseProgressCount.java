package com.lms.enrollment;

/** Number of enrollments of one course in one progress status (dashboard aggregation row). */
public record CourseProgressCount(Long courseId, String title, ProgressStatus status, Long count) {
}
