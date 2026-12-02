package com.lms.learner;

import com.lms.course.CourseRepository;
import java.time.Instant;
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

    @Transactional
    public EnrollmentResult enroll(Long learnerId, Long courseId) {
        if (!courses.existsPublishedById(courseId)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Course not found or not available");
        }

        if (enrollments.existsByLearnerIdAndCourseId(learnerId, courseId)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Already enrolled in this course");
        }

        Enrollment saved = enrollments.save(new Enrollment(learnerId, courseId));
        return new EnrollmentResult(saved.getId(), saved.getLearnerId(), saved.getCourseId(), saved.getEnrolledAt());
    }

    public record EnrollmentResult(Long enrollmentId, Long learnerId, Long courseId, Instant enrolledAt) {
    }
}
