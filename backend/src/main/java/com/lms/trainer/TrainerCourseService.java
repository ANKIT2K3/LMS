package com.lms.trainer;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.lms.auth.User;
import com.lms.course.Course;
import com.lms.course.CourseContentRepository;
import com.lms.course.CourseRepository;
import com.lms.course.CourseResponse;
import com.lms.course.CourseStatus;
import com.lms.course.TrainingMode;
import com.lms.learner.EnrollmentRepository;
import com.lms.enrollment.ProgressStatus;
import com.lms.location.LocationRepository;
import com.lms.session.TrainingSessionRepository;

/** Cohort (courses table) management. */
@Service
public class TrainerCourseService {
    private final CourseRepository courses;
    private final CourseAccess access;
    private final LocationRepository locations;
    private final CourseContentRepository contents;

    private final TrainingSessionRepository sessions;
    private final EnrollmentRepository enrollments;

    public TrainerCourseService(CourseRepository courses, CourseAccess access, LocationRepository locations,
                                CourseContentRepository contents, TrainingSessionRepository sessions,
                                EnrollmentRepository enrollments) {
        this.courses = courses;
        this.access = access;
        this.locations = locations;
        this.contents = contents;
        this.sessions = sessions;
        this.enrollments = enrollments;
    }

    @Transactional
    public CourseResponse create(User trainer, CourseRequest request) {
        Course course = Course.create();
        course.setTrainer(trainer);
        apply(course, request);
        course.setStatus(request.status() == null ? CourseStatus.DRAFT : request.status());
        course.setProgressStatus(ProgressStatus.NOT_STARTED);
        return CourseResponse.from(courses.saveAndFlush(course));
    }

    @Transactional(readOnly = true)
    public List<CourseResponse> list(User trainer, CourseStatus status) {
        List<Course> found = status == null
                ? courses.findByTrainer_IdOrderByCreatedAtDescIdDesc(trainer.getId())
                : courses.findByTrainer_IdAndStatusOrderByCreatedAtDescIdDesc(trainer.getId(), status);
        return found.stream().map(CourseResponse::from).toList();
    }

    @Transactional(readOnly = true)
    public CourseResponse get(User trainer, Long courseId) {
        return CourseResponse.from(access.requireOwned(trainer, courseId));
    }

    @Transactional
    public CourseResponse update(User trainer, Long courseId, CourseRequest request) {
        Course course = access.requireEditableForUpdate(trainer, courseId);
        if (request.capacity() != null && request.capacity() < enrollments.countByCourse_Id(courseId)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Capacity cannot be lower than the number of confirmed enrollments");
        }
        boolean modeChanged = request.trainingMode() != course.getTrainingMode();
        if (modeChanged && contents.countByCourse_Id(courseId) > 0) {
        throw new ResponseStatusException(HttpStatus.CONFLICT,"Remove the cohort's recorded content before changing its training mode");
}
        if (modeChanged && sessions.countByCourse_Id(courseId) > 0) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Delete or move the cohort's sessions before changing its training mode");
        }
        apply(course, request);
        return CourseResponse.from(courses.saveAndFlush(course));
    }

    @Transactional
    public CourseResponse changeStatus(User trainer, Long courseId, CourseStatus status) {
        Course course = access.requireOwnedForUpdate(trainer, courseId);
        course.setStatus(status);
        return CourseResponse.from(courses.saveAndFlush(course));
    }
    @Transactional
    public CourseResponse changeProgress(User trainer, Long courseId, ProgressStatus status) {
        Course course = access.requireEditableForUpdate(trainer, courseId);
        course.setProgressStatus(status);
        return CourseResponse.from(courses.saveAndFlush(course));
    }

     @Transactional
    public void delete(User trainer, Long courseId) {
        Course course = access.requireOwnedForUpdate(trainer, courseId);
        if (sessions.countByCourse_Id(courseId) > 0 || contents.countByCourse_Id(courseId) > 0
                || enrollments.countByCourse_Id(courseId) > 0) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Cohorts with sessions, content or learners cannot be deleted. Archive it instead.");
        }
        courses.delete(course);
    }

    private void apply(Course course, CourseRequest r) {
        if (r.startDate() != null && r.endDate() != null && r.endDate().isBefore(r.startDate())) {
            throw badRequest("endDate must not be before startDate");
        }
        if (r.trainingMode() == TrainingMode.OFFLINE) {
            if (r.locationId() == null) {
                throw badRequest("Offline cohorts require a locationId");
            }
            course.setLocation(locations.findByIdAndActiveTrue(r.locationId())
                    .orElseThrow(() -> badRequest("Unknown or inactive locationId " + r.locationId())));
        } else {
            if (r.locationId() != null) {
                throw badRequest("Online cohorts cannot have a locationId");
            }
            course.setLocation(null);
        }
        course.setTitle(r.title().trim());
        course.setDescription(r.description() == null || r.description().isBlank() ? null : r.description().trim());
        course.setTrainingMode(r.trainingMode());
        course.setStartDate(r.startDate());
        course.setEndDate(r.endDate());
        course.setDurationHours(r.durationHours());
        course.setCapacity(r.capacity());
    }

    static ResponseStatusException badRequest(String message) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
    }
}
