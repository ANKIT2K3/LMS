package com.lms.trainer;

import java.time.Instant;
import java.util.EnumMap;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.lms.auth.UserAccount;
import com.lms.course.CourseRepository;
import com.lms.course.CourseStatus;
import com.lms.enrollment.CourseProgressCount;
import com.lms.enrollment.EnrollmentRepository;
import com.lms.enrollment.ProgressStatus;
import com.lms.session.SessionResponse;
import com.lms.session.SessionStatus;
import com.lms.session.TrainingSessionRepository;

@Service
public class TrainerDashboardService {
    private static final int UPCOMING_LIMIT = 5;

    private final CourseRepository courses;
    private final EnrollmentRepository enrollments;
    private final TrainingSessionRepository sessions;

    public TrainerDashboardService(CourseRepository courses, EnrollmentRepository enrollments,
                                   TrainingSessionRepository sessions) {
        this.courses = courses;
        this.enrollments = enrollments;
        this.sessions = sessions;
    }

    public TrainerProfileResponse profile(UserAccount trainer) {
        return new TrainerProfileResponse(trainer.getId(), trainer.getFullName(), trainer.getEmail(),
                trainer.getRole().getCode());
    }

       @Transactional(readOnly = true)
    public DashboardResponse dashboard(UserAccount trainer) {
        Long id = trainer.getId();

        Map<CourseStatus, Long> byStatus = new EnumMap<>(CourseStatus.class);
        courses.statusCountsForTrainer(id).forEach(c -> byStatus.put(c.status(), c.count()));
        long draft = byStatus.getOrDefault(CourseStatus.DRAFT, 0L);
        long published = byStatus.getOrDefault(CourseStatus.PUBLISHED, 0L);
        long archived = byStatus.getOrDefault(CourseStatus.ARCHIVED, 0L);
        var courseSummary = new DashboardResponse.CourseSummary(draft + published + archived, draft, published, archived);

        Map<SessionStatus, Long> ev = new EnumMap<>(SessionStatus.class);
        sessions.eventStatusCounts(id).forEach(c -> ev.put(c.status(), c.count()));
        long scheduled = ev.getOrDefault(SessionStatus.SCHEDULED, 0L);
        long ongoing = ev.getOrDefault(SessionStatus.ONGOING, 0L);
        long evCompleted = ev.getOrDefault(SessionStatus.COMPLETED, 0L);
        long cancelled = ev.getOrDefault(SessionStatus.CANCELLED, 0L);
        var eventSummary = new DashboardResponse.EventSummary(
                scheduled + ongoing + evCompleted + cancelled, scheduled, ongoing, evCompleted, cancelled);

        Map<ProgressStatus, Long> progress = new EnumMap<>(ProgressStatus.class);
        enrollments.progressCountsForTrainer(id).forEach(c -> progress.put(c.status(), c.count()));
        long notStarted = progress.getOrDefault(ProgressStatus.NOT_STARTED, 0L);
        long inProgress = progress.getOrDefault(ProgressStatus.IN_PROGRESS, 0L);
        long completed  = progress.getOrDefault(ProgressStatus.COMPLETED, 0L);
        long total = notStarted + inProgress + completed;
        double rate = total == 0 ? 0.0 : Math.round(completed * 1000.0 / total) / 10.0;
        var learnerSummary = new DashboardResponse.LearnerSummary(enrollments.distinctLearnersForTrainer(id),
                total, notStarted, inProgress, completed, rate);

        var upcoming = sessions.findUpcoming(id, Instant.now(), PageRequest.of(0, UPCOMING_LIMIT)).stream()
                .map(SessionResponse::from).toList();

        return new DashboardResponse(courseSummary, eventSummary, learnerSummary,
                courseProgress(enrollments.courseProgressForTrainer(id)),
                courseProgress(enrollments.eventProgressForTrainer(id)), upcoming);
    }

    private static List<DashboardResponse.CourseProgress> courseProgress(List<CourseProgressCount> rows) {
        Map<Long, long[]> perCourse = new LinkedHashMap<>();   // [notStarted, inProgress, completed]
        Map<Long, String> titles = new HashMap<>();
        for (CourseProgressCount r : rows) {
            titles.put(r.courseId(), r.title());
            long[] c = perCourse.computeIfAbsent(r.courseId(), k -> new long[3]);
            switch (r.status()) {
                case NOT_STARTED -> c[0] += r.count();
                case IN_PROGRESS -> c[1] += r.count();
                case COMPLETED   -> c[2] += r.count();
    }
        }
        return perCourse.entrySet().stream()
                .map(e -> new DashboardResponse.CourseProgress(e.getKey(), titles.get(e.getKey()),
                        e.getValue()[0] + e.getValue()[1] + e.getValue()[2],
                        e.getValue()[0], e.getValue()[1], e.getValue()[2]))
                .sorted((a, b) -> a.title().compareToIgnoreCase(b.title()))
                .toList();
    }
}
