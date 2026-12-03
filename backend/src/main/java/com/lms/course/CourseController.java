package com.lms.course;

import com.lms.common.ApiResponse;
import com.lms.learner.LearnerCatalogService;
import com.lms.learner.LearnerCatalogService.CourseSummary;
import com.lms.session.LearnerSessionService;
import com.lms.session.LearnerSessionService.SessionDetail;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class CourseController {

    private final LearnerCatalogService catalog;
    private final LearnerSessionService sessionService;

    public CourseController(LearnerCatalogService catalog, LearnerSessionService sessionService) {
        this.catalog = catalog;
        this.sessionService = sessionService;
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
        return ApiResponse.of("Course fetched successfully", catalog.getCourseById(courseId));
    }

    @GetMapping("/api/courses/{courseId}/sessions")
    public ApiResponse<List<SessionDetail>> getCourseSessionsById(@PathVariable Long courseId) {
        List<SessionDetail> data = sessionService.getSessionsByCourse(courseId);
        String message = data.isEmpty()
                ? "No sessions found for this course"
                : data.size() + " session" + (data.size() == 1 ? "" : "s") + " found";
        return ApiResponse.of(message, data);
    }
}
