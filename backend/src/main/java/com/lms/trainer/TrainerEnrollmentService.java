package com.lms.trainer;

import java.time.Instant;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.function.Consumer;
import java.util.function.Function;
import java.util.function.Predicate;
import java.util.stream.Collectors;

import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.lms.auth.User;
import com.lms.common.LikePatterns;
import com.lms.course.Course;
import com.lms.course.CourseStatus;
import com.lms.learner.Enrollment;
import com.lms.learner.EnrollmentRepository;
import com.lms.enrollment.EnrollmentResponse;
import com.lms.enrollment.ProgressStatus;
import com.lms.session.TrainingSession;
import com.lms.session.TrainingSessionRepository;

/** Assigning learners to cohorts and events, and tracking per-learner progress. */
@Service
public class TrainerEnrollmentService {
    private static final int LEARNER_SEARCH_LIMIT = 50;

    private final EnrollmentRepository enrollments;
    private final LearnerDirectoryRepository learners;
    private final CourseAccess access;
    private final TrainingSessionRepository sessions;

    public TrainerEnrollmentService(EnrollmentRepository enrollments, LearnerDirectoryRepository learners,
                                    CourseAccess access, TrainingSessionRepository sessions) {
        this.enrollments = enrollments;
        this.learners = learners;
        this.access = access;
        this.sessions = sessions;
    }

    @Transactional(readOnly = true)
    public List<LearnerResponse> searchLearners(String search) {
        return learners.searchActiveLearners(LikePatterns.contains(search), PageRequest.of(0, LEARNER_SEARCH_LIMIT))
                .stream().map(u -> new LearnerResponse(u.getId(), u.getFullName(), u.getEmail())).toList();
    }

    // ---------- cohort ----------

    @Transactional
    public AssignmentResult assign(User trainer, Long courseId, List<Long> learnerIds) {
        Course course = access.requireOwnedForUpdate(trainer, courseId);
        if (course.getStatus() != CourseStatus.PUBLISHED) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Only published cohorts can be assigned to learners");
        }
        long seats = course.getCapacity() == null ? Long.MAX_VALUE
                : Math.max(0, course.getCapacity() - enrollments.countByCourse_Id(courseId));
        return enroll(trainer, learnerIds,
                id -> enrollments.existsByLearner_IdAndCourse_Id(id, courseId),
                e -> e.setCourse(course), seats);
    }

    @Transactional(readOnly = true)
    public List<EnrollmentResponse> forCourse(User trainer, Long courseId) {
        access.requireOwned(trainer, courseId);
        return enrollments.findByCourse_IdOrderByEnrolledAtDescIdDesc(courseId).stream()
                .map(EnrollmentResponse::from).toList();
    }

    // ---------- event ----------

    @Transactional
    public AssignmentResult assignToEvent(User trainer, Long eventId, List<Long> learnerIds) {
        TrainingSession event = sessions.findEventForUpdate(eventId)
                .filter(session -> trainer.getId().equals(session.getTrainerId()))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Event not found"));
        if (!event.getStatus().acceptsRegistration(event.getEndAt(), Instant.now())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Registration for this event is closed");
        }
        long seats = event.getCapacity() == null ? Long.MAX_VALUE
                : Math.max(0, event.getCapacity() - enrollments.countBySession_Id(eventId));
        return enroll(trainer, learnerIds,
                id -> enrollments.existsByLearner_IdAndSession_Id(id, eventId),
                e -> e.setSession(event), seats);
    }

    @Transactional(readOnly = true)
    public List<EnrollmentResponse> forEvent(User trainer, Long eventId) {
        requireEvent(trainer, eventId);
        return enrollments.findBySession_IdOrderByEnrolledAtDescIdDesc(eventId).stream()
                .map(EnrollmentResponse::from).toList();
    }

    // ---------- progress ----------

    /** Learner progress across the trainer's cohorts and events, optionally narrowed. */
    @Transactional(readOnly = true)
    public List<EnrollmentResponse> progress(User trainer, Long courseId, Long eventId,
                                             ProgressStatus status) {
        return enrollments.findAllForTrainer(trainer.getId()).stream()
                .filter(e -> courseId == null || (e.getCourse() != null && e.getCourse().getId().equals(courseId)))
                .filter(e -> eventId == null || (e.getSession() != null && e.getSession().getId().equals(eventId)))
                .filter(e -> status == null || e.getProgressStatus() == status)
                .map(EnrollmentResponse::from).toList();
    }

    @Transactional
    public EnrollmentResponse updateProgress(User trainer, Long enrollmentId, ProgressStatus status) {
        Enrollment e = find(trainer, enrollmentId);
        e.setProgressStatus(status);
        if (status == ProgressStatus.COMPLETED) {
            if (e.getCompletedAt() == null) {
                e.setCompletedAt(Instant.now());
            }
        } else {
            e.setCompletedAt(null);
        }
        return EnrollmentResponse.from(enrollments.saveAndFlush(e));
    }

    /** Only assignments the learner has not started can be withdrawn. */
    @Transactional
    public void unassign(User trainer, Long enrollmentId) {
        Enrollment e = find(trainer, enrollmentId);
        if (e.getProgressStatus() != ProgressStatus.NOT_STARTED) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Only assignments that have not been started can be removed");
        }
        enrollments.delete(e);
    }

    // ---------- helpers ----------

    private AssignmentResult enroll(User trainer, List<Long> learnerIds, Predicate<Long> alreadyEnrolled,
                                    Consumer<Enrollment> target, long seatsLeft) {
        var ids = new LinkedHashSet<>(learnerIds);
        Map<Long, User> found = learners.findActiveLearnersByIds(ids).stream()
                .collect(Collectors.toMap(User::getId, Function.identity()));

        List<EnrollmentResponse> assigned = new ArrayList<>();
        List<AssignmentResult.Skipped> skipped = new ArrayList<>();
        for (Long id : ids) {
            User learner = found.get(id);
            if (learner == null) {
                skipped.add(new AssignmentResult.Skipped(id, "Not an active learner"));
            } else if (alreadyEnrolled.test(id)) {
                skipped.add(new AssignmentResult.Skipped(id, "Already enrolled"));
            } else if (seatsLeft <= 0) {
                skipped.add(new AssignmentResult.Skipped(id, "No seats left"));
            } else {
                Enrollment e = Enrollment.create();
                target.accept(e);
                e.setLearner(learner);
                e.setAssignedBy(trainer);
                e.setProgressStatus(ProgressStatus.NOT_STARTED);
                assigned.add(EnrollmentResponse.from(enrollments.saveAndFlush(e)));
                seatsLeft--;
            }
        }
        return new AssignmentResult(assigned, skipped);
    }

    private TrainingSession requireEvent(User trainer, Long eventId) {
        return sessions.findByIdAndTrainerIdAndCourseIsNull(eventId, trainer.getId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Event not found"));
    }

    private Enrollment find(User trainer, Long enrollmentId) {
        return enrollments.findOwned(enrollmentId, trainer.getId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Enrollment not found"));
    }
}
