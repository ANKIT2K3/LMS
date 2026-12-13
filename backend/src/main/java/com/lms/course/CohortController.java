package com.lms.course;

import com.lms.auth.LmsUserDetails;
import com.lms.common.ApiResponse;
import com.lms.learner.LearnerCatalogService;
import com.lms.learner.LearnerCatalogService.CourseSummary;
import com.lms.session.LearnerSessionService;
import com.lms.session.LearnerSessionService.SessionDetail;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

/**
 * Public cohort endpoints + learner upcoming cohort sessions.
 *
 * A cohort is a named program that groups multiple sessions.
 * Sessions = cohort-linked training sessions.
 * Events   = standalone sessions (separate entity, see /api/events).
 */
@RestController
public class CohortController {

    private final LearnerCatalogService catalog;
    private final LearnerSessionService sessionService;

    public CohortController(LearnerCatalogService catalog, LearnerSessionService sessionService) {
        this.catalog = catalog;
        this.sessionService = sessionService;
    }

    /** GET /api/cohorts — list all cohorts */
    @GetMapping("/api/cohorts")
    public ApiResponse<List<CourseSummary>> listAllCohorts() {
        List<CourseSummary> data = catalog.listAllCourses();
        String message = data.isEmpty()
                ? "No cohorts available"
                : "Showing " + data.size() + " cohort" + (data.size() == 1 ? "" : "s");
        return ApiResponse.of(message, data);
    }

    /** GET /api/cohorts/{cohortId} — get a cohort by ID */
    @GetMapping("/api/cohorts/{cohortId}")
    public ApiResponse<CourseSummary> getCohortById(@PathVariable Long cohortId) {
        return ApiResponse.of("Cohort fetched successfully", catalog.getCourseById(cohortId));
    }

    /** GET /api/cohorts/{cohortId}/sessions — all sessions belonging to a cohort */
    @GetMapping("/api/cohorts/{cohortId}/sessions")
    public ApiResponse<List<SessionDetail>> getCohortSessions(@PathVariable Long cohortId) {
        List<SessionDetail> data = sessionService.getSessionsByCohort(cohortId);
        String message = data.isEmpty()
                ? "No sessions found for this cohort"
                : data.size() + " session" + (data.size() == 1 ? "" : "s") + " found";
        return ApiResponse.of(message, data);
    }

    /**
     * GET /api/learner/cohorts/upcoming
     * Upcoming SCHEDULED cohort sessions from the learner's cohort enrollments.
     * Requires authentication.
     */
    @GetMapping("/api/learner/cohorts/upcoming")
    public ApiResponse<List<SessionDetail>> upcomingCohortSessions(
            @AuthenticationPrincipal LmsUserDetails principal) {
        if (principal == null) throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);
        List<SessionDetail> data = sessionService.getUpcomingCohortSessions(principal.getAccount().getId());
        String message = data.isEmpty()
                ? "No upcoming cohort sessions"
                : "You have " + data.size() + " upcoming cohort session" + (data.size() == 1 ? "" : "s");
        return ApiResponse.of(message, data);
    }
}
