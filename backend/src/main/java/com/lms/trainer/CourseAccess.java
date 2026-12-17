package com.lms.trainer;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;

import com.lms.auth.User;
import com.lms.course.Course;
import com.lms.course.CourseRepository;
import com.lms.course.CourseStatus;

/** Ownership checks shared by every trainer service. */
@Component
public class CourseAccess {
    private final CourseRepository courses;

    public CourseAccess(CourseRepository courses) {
        this.courses = courses;
    }

    /** Not-owned and non-existent courses both return 404 so other trainers' course ids are not revealed. */
    public Course requireOwned(User trainer, Long courseId) {
        return courses.findByIdAndTrainer_Id(courseId, trainer.getId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Course not found"));
    }

    public Course requireOwnedForUpdate(User trainer, Long courseId) {
        return courses.findOwnedForUpdate(courseId, trainer.getId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Course not found"));
    }

    public Course requireEditable(User trainer, Long courseId) {
        return requireEditable(requireOwned(trainer, courseId));
    }

    public Course requireEditableForUpdate(User trainer, Long courseId) {
        return requireEditable(requireOwnedForUpdate(trainer, courseId));
    }

    private static Course requireEditable(Course course) {
        if (course.getStatus() == CourseStatus.ARCHIVED) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Archived courses cannot be changed");
        }
        return course;
    }
}
