package com.lms.trainer;

import com.lms.auth.UserAccount;
import com.lms.common.LikePatterns;
import com.lms.course.Course;
import com.lms.course.CourseStatus;
import com.lms.enrollment.Enrollment;
import com.lms.enrollment.EnrollmentRepository;
import com.lms.enrollment.EnrollmentResponse;
import com.lms.enrollment.ProgressStatus;
import com.lms.lookup.Lookup;
import com.lms.lookup.LookupService;
import java.time.Instant;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

/** Assigning courses to learners and tracking their completion status. */
@Service
public class TrainerEnrollmentService {
    private static final int LEARNER_SEARCH_LIMIT = 50;

    private final EnrollmentRepository enrollments;
    private final LearnerDirectoryRepository learners;
    private final CourseAccess access;
    private final LookupService lookups;

    public TrainerEnrollmentService(EnrollmentRepository enrollments, LearnerDirectoryRepository learners,
                                    CourseAccess access, LookupService lookups) {
        this.enrollments = enrollments;
        this.learners = learners;
        this.access = access;
        this.lookups = lookups;
    }

    @Transactional(readOnly = true)
    public List<LearnerResponse> searchLearners(String search) {
        return learners.searchActiveLearners(LikePatterns.contains(search), PageRequest.of(0, LEARNER_SEARCH_LIMIT))
                .stream().map(u -> new LearnerResponse(u.getId(), u.getFullName(), u.getEmail())).toList();
    }

    @Transactional
    public AssignmentResult assign(UserAccount trainer, Long courseId, List<Long> learnerIds) {
        Course course = access.requireOwned(trainer, courseId);
        if (!CourseStatus.PUBLISHED.name().equals(course.getStatus().getCode())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Only published courses can be assigned to learners");
        }
        Lookup notStarted = lookups.get(LookupService.PROGRESS_STATUS, ProgressStatus.NOT_STARTED.name());
        var ids = new LinkedHashSet<>(learnerIds);
        Map<Long, UserAccount> found = learners.findActiveLearnersByIds(ids).stream()
                .collect(Collectors.toMap(UserAccount::getId, Function.identity()));

        List<EnrollmentResponse> assigned = new ArrayList<>();
        List<AssignmentResult.Skipped> skipped = new ArrayList<>();
        for (Long id : ids) {
            UserAccount learner = found.get(id);
            if (learner == null) {
                skipped.add(new AssignmentResult.Skipped(id, "Not an active learner"));
            } else if (enrollments.existsByCourse_IdAndLearner_Id(courseId, id)) {
                skipped.add(new AssignmentResult.Skipped(id, "Already assigned to this course"));
            } else {
                Enrollment e = Enrollment.create();
                e.setCourse(course);
                e.setLearner(learner);
                e.setAssignedBy(trainer);
                e.setProgressStatus(notStarted);
                e.setAssignedAt(Instant.now());
                assigned.add(EnrollmentResponse.from(enrollments.saveAndFlush(e)));
            }
        }
        return new AssignmentResult(assigned, skipped);
    }

    @Transactional(readOnly = true)
    public List<EnrollmentResponse> forCourse(UserAccount trainer, Long courseId) {
        access.requireOwned(trainer, courseId);
        return enrollments.findByCourse_IdOrderByAssignedAtDescIdDesc(courseId).stream()
                .map(EnrollmentResponse::from).toList();
    }

    /** Learner progress across all of the trainer's courses, optionally narrowed by course and/or status. */
    @Transactional(readOnly = true)
    public List<EnrollmentResponse> progress(UserAccount trainer, Long courseId, ProgressStatus status) {
        return enrollments.findByCourse_Trainer_IdOrderByAssignedAtDescIdDesc(trainer.getId()).stream()
                .filter(e -> courseId == null || e.getCourse().getId().equals(courseId))
                .filter(e -> status == null || e.getProgressStatus().getCode().equals(status.name()))
                .map(EnrollmentResponse::from).toList();
    }

    @Transactional
    public EnrollmentResponse updateProgress(UserAccount trainer, Long enrollmentId, ProgressStatus status) {
        Enrollment e = find(trainer, enrollmentId);
        e.setProgressStatus(lookups.get(LookupService.PROGRESS_STATUS, status.name()));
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
    public void unassign(UserAccount trainer, Long enrollmentId) {
        Enrollment e = find(trainer, enrollmentId);
        if (!ProgressStatus.NOT_STARTED.name().equals(e.getProgressStatus().getCode())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Only assignments that have not been started can be removed");
        }
        enrollments.delete(e);
    }

    private Enrollment find(UserAccount trainer, Long enrollmentId) {
        return enrollments.findByIdAndCourse_Trainer_Id(enrollmentId, trainer.getId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Enrollment not found"));
    }
}
