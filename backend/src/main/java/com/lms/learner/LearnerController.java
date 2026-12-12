package com.lms.learner;

import com.lms.auth.LmsUserDetails;
import com.lms.common.ApiResponse;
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

    private final LearnerEnrollmentService enrollment;
    private final LearnerDashboardService  dashboard;

    public LearnerController(LearnerEnrollmentService enrollment,
                             LearnerDashboardService dashboard) {
        this.enrollment = enrollment;
        this.dashboard  = dashboard;
    }

    /** POST /api/learner/cohorts/{cohortId}/enroll — enroll in a cohort */
    @PostMapping("/cohorts/{cohortId}/enroll")
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<EnrollmentResult> enrollInCohort(
            @PathVariable Long cohortId,
            @AuthenticationPrincipal LmsUserDetails principal) {
        requireAuth(principal);
        EnrollmentResult result = enrollment.enrollInCohort(principal.getAccount().getId(), cohortId);
        return ApiResponse.of("You have successfully enrolled in the cohort", result);
    }

    /** POST /api/learner/events/{eventId}/enroll — enroll in a standalone event */
    @PostMapping("/events/{eventId}/enroll")
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<EnrollmentResult> enrollInEvent(
            @PathVariable Long eventId,
            @AuthenticationPrincipal LmsUserDetails principal) {
        requireAuth(principal);
        EnrollmentResult result = enrollment.enrollInEvent(principal.getAccount().getId(), eventId);
        return ApiResponse.of("You have successfully enrolled in the event", result);
    }

    /** GET /api/learner/my-cohorts — enrolled cohorts */
    @GetMapping("/my-cohorts")
    public ApiResponse<List<EnrolledCourseDetail>> myEnrolledCohorts(
            @AuthenticationPrincipal LmsUserDetails principal) {
        requireAuth(principal);
        List<EnrolledCourseDetail> data = enrollment.listEnrolledCourses(principal.getAccount().getId());
        String message = data.isEmpty()
                ? "You have not enrolled in any cohorts yet"
                : "You are enrolled in " + data.size() + " cohort" + (data.size() == 1 ? "" : "s");
        return ApiResponse.of(message, data);
    }

    /** GET /api/learner/dashboard */
    @GetMapping("/dashboard")
    public ApiResponse<DashboardSummary> getDashboard(
            @AuthenticationPrincipal LmsUserDetails principal) {
        requireAuth(principal);
        DashboardSummary data = dashboard.getDashboard(principal.getAccount().getId());
        return ApiResponse.of("Dashboard loaded successfully", data);
    }

    private void requireAuth(LmsUserDetails principal) {
        if (principal == null)
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);
    }
}
