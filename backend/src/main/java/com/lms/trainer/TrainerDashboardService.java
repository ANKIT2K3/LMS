package com.lms.trainer;

import com.lms.auth.UserAccount;
import com.lms.common.CodeCount;
import com.lms.course.CourseRepository;
import com.lms.enrollment.CourseProgressCount;
import com.lms.enrollment.EnrollmentRepository;
import com.lms.session.SessionResponse;
import com.lms.session.TrainingSessionRepository;
import java.time.Instant;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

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

        Map<String, Long> byStatus = toMap(courses.statusCountsForTrainer(id));
        long draft = byStatus.getOrDefault("DRAFT", 0L);
        long published = byStatus.getOrDefault("PUBLISHED", 0L);
        long archived = byStatus.getOrDefault("ARCHIVED", 0L);
        var courseSummary = new DashboardResponse.CourseSummary(draft + published + archived, draft, published, archived);

        Map<String, Long> progress = toMap(enrollments.progressCountsForTrainer(id));
        long notStarted = progress.getOrDefault("NOT_STARTED", 0L);
        long inProgress = progress.getOrDefault("IN_PROGRESS", 0L);
        long completed = progress.getOrDefault("COMPLETED", 0L);
        long total = notStarted + inProgress + completed;
        double rate = total == 0 ? 0.0 : Math.round(completed * 1000.0 / total) / 10.0;
        var learnerSummary = new DashboardResponse.LearnerSummary(enrollments.distinctLearnersForTrainer(id),
                total, notStarted, inProgress, completed, rate);

        var upcoming = sessions.findUpcoming(id, Instant.now(), PageRequest.of(0, UPCOMING_LIMIT)).stream()
                .map(SessionResponse::from).toList();

        return new DashboardResponse(courseSummary, learnerSummary,
                courseProgress(enrollments.courseProgressForTrainer(id)), upcoming);
    }

    private static Map<String, Long> toMap(List<CodeCount> counts) {
        Map<String, Long> map = new HashMap<>();
        counts.forEach(c -> map.put(c.code(), c.count()));
        return map;
    }

    private static List<DashboardResponse.CourseProgress> courseProgress(List<CourseProgressCount> rows) {
        Map<Long, long[]> perCourse = new LinkedHashMap<>();   // [notStarted, inProgress, completed]
        Map<Long, String> titles = new HashMap<>();
        for (CourseProgressCount r : rows) {
            titles.put(r.courseId(), r.title());
            long[] c = perCourse.computeIfAbsent(r.courseId(), k -> new long[3]);
            switch (r.code()) {
                case "NOT_STARTED" -> c[0] += r.count();
                case "IN_PROGRESS" -> c[1] += r.count();
                case "COMPLETED" -> c[2] += r.count();
                default -> { }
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
