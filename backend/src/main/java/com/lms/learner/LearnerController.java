package com.lms.learner;

import com.lms.auth.LmsUserDetails;
import com.lms.common.ApiResponse;
import com.lms.learner.LearnerCatalogService.CourseSummary;
import com.lms.learner.LearnerDashboardService.DashboardSummary;
import com.lms.learner.LearnerEnrollmentService.EnrolledCourseDetail;
import com.lms.learner.LearnerEnrollmentService.EnrollmentResult;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/learner")
public class LearnerController {

    private final LearnerCatalogService catalog;
    private final LearnerEnrollmentService enrollment;
    private final LearnerDashboardService dashboard;

    public LearnerController(LearnerCatalogService catalog,
                             LearnerEnrollmentService enrollment,
                             LearnerDashboardService dashboard) {
        this.catalog = catalog;
        this.enrollment = enrollment;
        this.dashboard = dashboard;
    }

    @GetMapping("/api/all-courses")
    public ApiResponse<List<CourseSummary>> listCourses() {
        List<CourseSummary> data = catalog.listAllCourses();
        String message = data.isEmpty()
                ? "No courses are available at the moment"
                : "Showing " + data.size() + " course" + (data.size() == 1 ? "" : "s");
        return ApiResponse.of(message, data);
    }

    @PostMapping("/courses/{courseId}/enroll")
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<EnrollmentResult> enroll(@PathVariable Long courseId,
                                                @AuthenticationPrincipal LmsUserDetails principal) {
        if (principal == null) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);
        }
        if (!"LEARNER".equals(principal.getAccount().getRole().getCode())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only learners can enroll");
        }
        EnrollmentResult result = enrollment.enroll(principal.getAccount().getId(), courseId);
        return ApiResponse.of("You have successfully enrolled in the course", result);
    }

    @GetMapping("/my-courses")
    public ApiResponse<List<EnrolledCourseDetail>> myEnrolledCourses(
            @AuthenticationPrincipal LmsUserDetails principal) {
        if (principal == null) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);
        }
        if (!"LEARNER".equals(principal.getAccount().getRole().getCode())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only learners can view enrolled courses");
        }
        List<EnrolledCourseDetail> data = enrollment.listEnrolledCourses(principal.getAccount().getId());
        String message = data.isEmpty()
                ? "You have not enrolled in any courses yet"
                : "You are enrolled in " + data.size() + " course" + (data.size() == 1 ? "" : "s");
        return ApiResponse.of(message, data);
    }

    @GetMapping("/dashboard")
    public ApiResponse<DashboardSummary> getDashboard(@AuthenticationPrincipal LmsUserDetails principal) {
        if (principal == null) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);
        }
        if (!"LEARNER".equals(principal.getAccount().getRole().getCode())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only learners can view their dashboard");
        }
        DashboardSummary data = dashboard.getDashboard(principal.getAccount().getId());
        return ApiResponse.of("Dashboard loaded successfully", data);
    }
}
