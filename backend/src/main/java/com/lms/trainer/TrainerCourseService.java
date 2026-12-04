package com.lms.trainer;

import com.lms.auth.UserAccount;
import com.lms.course.Course;
import com.lms.course.CourseContentRepository;
import com.lms.course.CourseRepository;
import com.lms.course.CourseResponse;
import com.lms.course.CourseStatus;
import com.lms.course.TrainingMode;
import com.lms.location.LocationRepository;
import com.lms.lookup.LookupService;
import com.lms.session.TrainingSessionRepository;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class TrainerCourseService {
    private final CourseRepository courses;
    private final CourseAccess access;
    private final LookupService lookups;
    private final LocationRepository locations;
    private final CourseContentRepository contents;
    private final TrainingSessionRepository sessions;

    public TrainerCourseService(CourseRepository courses, CourseAccess access, LookupService lookups,
                                LocationRepository locations, CourseContentRepository contents,
                                TrainingSessionRepository sessions) {
        this.courses = courses;
        this.access = access;
        this.lookups = lookups;
        this.locations = locations;
        this.contents = contents;
        this.sessions = sessions;
    }

    @Transactional
    public CourseResponse create(UserAccount trainer, CourseRequest request) {
        Course course = Course.create();
        course.setTrainer(trainer);
        apply(course, request);
        CourseStatus status = request.status() == null ? CourseStatus.DRAFT : request.status();
        course.setStatus(lookups.get(LookupService.COURSE_STATUS, status.name()));
        course.setProgressStatus(lookups.get(LookupService.PROGRESS_STATUS, "NOT_STARTED"));
        return CourseResponse.from(courses.saveAndFlush(course));
    }

    @Transactional(readOnly = true)
    public List<CourseResponse> list(UserAccount trainer, CourseStatus status) {
        List<Course> found = status == null
                ? courses.findByTrainer_IdOrderByCreatedAtDescIdDesc(trainer.getId())
                : courses.findByTrainer_IdAndStatus_CodeOrderByCreatedAtDescIdDesc(trainer.getId(), status.name());
        return found.stream().map(CourseResponse::from).toList();
    }

    @Transactional(readOnly = true)
    public CourseResponse get(UserAccount trainer, Long courseId) {
        return CourseResponse.from(access.requireOwned(trainer, courseId));
    }

    @Transactional
    public CourseResponse update(UserAccount trainer, Long courseId, CourseRequest request) {
        Course course = access.requireEditable(trainer, courseId);
        boolean modeChanged = !request.trainingMode().name().equals(course.getTrainingMode().getCode());
        if (modeChanged && (contents.countByCourse_Id(courseId) > 0 || sessions.countByCourse_Id(courseId) > 0)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Remove the course's recorded content and sessions before changing its training mode");
        }
        apply(course, request);
        return CourseResponse.from(courses.saveAndFlush(course));
    }

    /** Publish (learners can see it), move back to draft, or archive. */
    @Transactional
    public CourseResponse changeStatus(UserAccount trainer, Long courseId, CourseStatus status) {
        Course course = access.requireOwned(trainer, courseId);
        course.setStatus(lookups.get(LookupService.COURSE_STATUS, status.name()));
        return CourseResponse.from(courses.saveAndFlush(course));
    }

    private void apply(Course course, CourseRequest r) {
        if (r.startDate() != null && r.endDate() != null && r.endDate().isBefore(r.startDate())) {
            throw badRequest("endDate must not be before startDate");
        }
        if (r.trainingMode() == TrainingMode.OFFLINE) {
            if (r.locationId() == null) {
                throw badRequest("Offline courses require a locationId");
            }
            course.setLocation(locations.findByIdAndActiveTrue(r.locationId())
                    .orElseThrow(() -> badRequest("Unknown or inactive locationId " + r.locationId())));
        } else {
            if (r.locationId() != null) {
                throw badRequest("Online courses cannot have a locationId");
            }
            course.setLocation(null);
        }
        course.setTitle(r.title().trim());
        course.setDescription(r.description() == null || r.description().isBlank() ? null : r.description().trim());
        course.setTrainingMode(lookups.get(LookupService.TRAINING_MODE, r.trainingMode().name()));
        course.setStartDate(r.startDate());
        course.setEndDate(r.endDate());
        course.setDurationHours(r.durationHours());
    }

    static ResponseStatusException badRequest(String message) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
    }
}
