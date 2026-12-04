package com.lms.trainer;

import com.lms.auth.UserAccount;
import com.lms.course.Course;
import com.lms.course.CourseRepository;
import com.lms.course.CourseStatus;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;

/** Ownership checks shared by every trainer service. */
@Component
public class CourseAccess {
    private final CourseRepository courses;

    public CourseAccess(CourseRepository courses) {
        this.courses = courses;
    }

    /** Not-owned and non-existent courses both return 404 so other trainers' course ids are not revealed. */
    public Course requireOwned(UserAccount trainer, Long courseId) {
        return courses.findByIdAndTrainer_Id(courseId, trainer.getId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Course not found"));
    }

    public Course requireEditable(UserAccount trainer, Long courseId) {
        Course course = requireOwned(trainer, courseId);
        if (CourseStatus.ARCHIVED.name().equals(course.getStatus().getCode())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Archived courses cannot be changed");
        }
        return course;
    }
}
