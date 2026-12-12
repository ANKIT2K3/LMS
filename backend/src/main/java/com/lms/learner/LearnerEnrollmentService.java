package com.lms.learner;

import com.lms.course.CourseRepository;
import com.lms.learner.LearnerCatalogService.LocationInfo;
import com.lms.learner.LearnerCatalogService.TrainerInfo;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class LearnerEnrollmentService {

    private final EnrollmentRepository enrollments;
    private final CourseRepository courses;

    public LearnerEnrollmentService(EnrollmentRepository enrollments, CourseRepository courses) {
        this.enrollments = enrollments;
        this.courses = courses;
    }

    /**
     * Enroll a learner in a cohort (cohort-level enrollment only).
     * Sessions under the cohort are accessed via cohort enrollment — no separate session rows created.
     */
    @Transactional
    public EnrollmentResult enrollInCohort(Long learnerId, Long courseId) {
        if (!courses.existsPublishedById(courseId)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Cohort not found or not available");
        }
        if (enrollments.existsByLearnerIdAndCourseId(learnerId, courseId)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Already enrolled in this cohort");
        }

        Enrollment cohortEnrollment = enrollments.save(Enrollment.forCohort(learnerId, courseId));

        return new EnrollmentResult(
                cohortEnrollment.getId(), learnerId, courseId, null, cohortEnrollment.getEnrolledAt());
    }

    /**
     * Enroll a learner directly in a standalone event (session with no cohort).
     */
    @Transactional
    public EnrollmentResult enrollInEvent(Long learnerId, Long eventId) {
        if (enrollments.existsByLearnerIdAndSessionId(learnerId, eventId)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Already enrolled in this event");
        }

        Enrollment saved = enrollments.save(Enrollment.forSession(learnerId, eventId));
        return new EnrollmentResult(
                saved.getId(), learnerId, null, eventId, saved.getEnrolledAt());
    }

    @Transactional(readOnly = true)
    public List<EnrolledCourseDetail> listEnrolledCourses(Long learnerId) {
        return enrollments.findEnrolledCoursesByLearnerId(learnerId).stream()
                .map(row -> {
                    TrainerInfo trainer = new TrainerInfo(
                            row.getTrainer_id(), row.getTrainer_name(), row.getTrainer_email());
                    LocationInfo location = row.getLocation_id() == null ? null
                            : new LocationInfo(
                                    row.getLocation_id(), row.getLocation_name(), row.getCity_name());
                    return new EnrolledCourseDetail(
                            row.getEnrollment_id(),
                            row.getEnrolled_at(),
                            row.getCourse_id(),
                            row.getTitle(),
                            row.getDescription(),
                            row.getTraining_mode(),
                            row.getStart_date(),
                            row.getEnd_date(),
                            row.getDuration_hours(),
                            row.getStatus(),
                            row.getProgress_status(),
                            trainer,
                            location);
                })
                .toList();
    }

    // ── Response records ──────────────────────────────────────────────────────

    public record EnrollmentResult(
            Long    enrollmentId,
            Long    learnerId,
            Long    courseId,    // null for event enrollment
            Long    sessionId,   // null for cohort enrollment; holds the event's session_id
            Instant enrolledAt) {}

    public record EnrolledCourseDetail(
            Long       enrollmentId,
            Instant    enrolledAt,
            Long       courseId,
            String     title,
            String     description,
            String     trainingMode,
            LocalDate  startDate,
            LocalDate  endDate,
            BigDecimal durationHours,
            String     status,
            String     progressStatus,
            TrainerInfo  trainer,
            LocationInfo location) {}
}
