package com.lms.session;

import com.lms.auth.LmsUserDetails;
import com.lms.common.ApiResponse;
import com.lms.session.LearnerSessionService.SessionDetail;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

/**
 * Learner-scoped session and event endpoints — auth required.
 *
 * Events   = standalone sessions (direct enrollment, course_id IS NULL) → /api/learner/events/**
 * Sessions = cohort-linked sessions (via cohort enrollment)             → /api/learner/cohorts/upcoming
 * History  = all past sessions + events combined                        → /api/learner/sessions/history
 * Completed = all completed sessions + events combined                  → /api/learner/sessions/completed
 */
@RestController
public class LearnerSessionController {

    private final LearnerSessionService service;

    public LearnerSessionController(LearnerSessionService service) {
        this.service = service;
    }

    /**
     * GET /api/learner/events
     * All standalone events the learner is directly enrolled in.
     */
    @GetMapping("/api/learner/events")
    public ApiResponse<java.util.List<SessionDetail>> myEvents(
            @AuthenticationPrincipal LmsUserDetails principal) {
        requireAuth(principal);
        List<SessionDetail> data = service.getEnrolledEvents(principal.getAccount().getId());
        String message = data.isEmpty()
                ? "You have not enrolled in any events yet"
                : "You are enrolled in " + data.size() + " event" + (data.size() == 1 ? "" : "s");
        return ApiResponse.of(message, data);
    }

    /**
     * GET /api/learner/events/upcoming
     * Upcoming SCHEDULED standalone events the learner is directly enrolled in.
     */
    @GetMapping("/api/learner/events/upcoming")
    public ApiResponse<List<SessionDetail>> upcomingEvents(
            @AuthenticationPrincipal LmsUserDetails principal) {
        requireAuth(principal);
        List<SessionDetail> data = service.getUpcomingEvents(principal.getAccount().getId());
        String message = data.isEmpty()
                ? "No upcoming events"
                : "You have " + data.size() + " upcoming event" + (data.size() == 1 ? "" : "s");
        return ApiResponse.of(message, data);
    }

    /**
     * GET /api/learner/sessions/completed
     * All completed sessions and events across both cohort and direct enrollments.
     */
    @GetMapping("/api/learner/sessions/completed")
    public ApiResponse<List<SessionDetail>> completedSessions(
            @AuthenticationPrincipal LmsUserDetails principal) {
        requireAuth(principal);
        List<SessionDetail> data = service.getCompletedSessions(principal.getAccount().getId());
        String message = data.isEmpty()
                ? "No completed sessions or events"
                : "You have " + data.size() + " completed session" + (data.size() == 1 ? "" : "s");
        return ApiResponse.of(message, data);
    }

    /**
     * GET /api/learner/sessions/history
     * All past sessions and events (start_at < NOW) across both cohort and direct enrollments,
     * ordered most recent first.
     */
    @GetMapping("/api/learner/sessions/history")
    public ApiResponse<List<SessionDetail>> sessionHistory(
            @AuthenticationPrincipal LmsUserDetails principal) {
        requireAuth(principal);
        List<SessionDetail> data = service.getSessionHistory(principal.getAccount().getId());
        String message = data.isEmpty()
                ? "No session history"
                : data.size() + " session" + (data.size() == 1 ? "" : "s") + " in history";
        return ApiResponse.of(message, data);
    }

    private void requireAuth(LmsUserDetails principal) {
        if (principal == null)
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);
    }
}
