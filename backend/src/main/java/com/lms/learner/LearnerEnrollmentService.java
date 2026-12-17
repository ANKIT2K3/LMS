package com.lms.learner;

import com.lms.auth.User;
import com.lms.course.Course;
import com.lms.course.CourseRepository;
import com.lms.course.CourseStatus;
import com.lms.learner.LearnerCatalogService.LocationInfo;
import com.lms.learner.LearnerCatalogService.TrainerInfo;
import com.lms.session.TrainingSession;
import com.lms.session.TrainingSessionRepository;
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
    private final TrainingSessionRepository sessions;

    public LearnerEnrollmentService(EnrollmentRepository enrollments, CourseRepository courses,
                                    TrainingSessionRepository sessions) {
        this.enrollments = enrollments;
        this.courses = courses;
        this.sessions = sessions;
    }

    /**
     * Enroll a learner in a cohort (cohort-level enrollment only).
     * Sessions under the cohort are accessed via cohort enrollment — no separate session rows created.
     */
    @Transactional
    public EnrollmentResult enrollInCohort(User learner, Long courseId) {
        Long learnerId = learner.getId();
        Course course = courses.findForUpdate(courseId).filter(candidate -> candidate.getStatus() == CourseStatus.PUBLISHED)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Cohort not found or not available"));
        if (enrollments.existsByLearner_IdAndCourse_Id(learnerId, courseId)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Already enrolled in this cohort");
        }

        if (course.getCapacity() != null && enrollments.countByCourse_Id(courseId) >= course.getCapacity()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "No seats left for this cohort");
        }

        Enrollment enrollment = Enrollment.create();
        enrollment.setLearner(learner);
        enrollment.setCourse(course);
        Enrollment cohortEnrollment = enrollments.saveAndFlush(enrollment);

        return new EnrollmentResult(
                cohortEnrollment.getId(), learnerId, courseId, null, cohortEnrollment.getEnrolledAt());
    }

    /**
     * Enroll a learner directly in a standalone event (session with no cohort).
     */
    @Transactional
    public EnrollmentResult enrollInEvent(User learner, Long eventId) {
        Long learnerId = learner.getId();
        TrainingSession event = sessions.findEventForUpdate(eventId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Event not found"));
        if (enrollments.existsByLearner_IdAndSession_Id(learnerId, eventId)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Already enrolled in this event");
        }
        if (!event.getStatus().acceptsRegistration(event.getEndAt(), Instant.now())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Registration for this event is closed");
        }
        if (event.getCapacity() != null && enrollments.countBySession_Id(eventId) >= event.getCapacity()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "No seats left for this event");
        }

        Enrollment enrollment = Enrollment.create();
        enrollment.setLearner(learner);
        enrollment.setSession(event);
        Enrollment saved = enrollments.saveAndFlush(enrollment);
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
