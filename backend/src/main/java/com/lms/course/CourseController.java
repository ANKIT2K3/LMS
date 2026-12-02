package com.lms.course;

import com.lms.common.ApiResponse;
import com.lms.learner.LearnerCatalogService;
import com.lms.learner.LearnerCatalogService.CourseSummary;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class CourseController {

    private final LearnerCatalogService catalog;

    public CourseController(LearnerCatalogService catalog) {
        this.catalog = catalog;
    }

    @GetMapping("/api/all-courses")
    public ApiResponse<List<CourseSummary>> listAllCourses() {
        List<CourseSummary> data = catalog.listAllCourses();
        String message = data.isEmpty()
                ? "No courses are available at the moment"
                : "Showing " + data.size() + " course" + (data.size() == 1 ? "" : "s");
        return ApiResponse.of(message, data);
    }

    @GetMapping("/api/courses/{courseId}")
    public ApiResponse<CourseSummary> getCourseById(@PathVariable Long courseId) {
        CourseSummary data = catalog.getCourseById(courseId);
        return ApiResponse.of("Course fetched successfully", data);
    }
}
