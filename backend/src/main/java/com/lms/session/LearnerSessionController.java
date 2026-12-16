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
 * Upcoming and ongoing lists combine cohort and direct enrollments       → /api/learner/sessions/{upcoming,ongoing}
 * Completed = sessions with status COMPLETED across both enrollment types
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

    /** Upcoming cohort sessions and standalone events for the learner. */
    @GetMapping("/api/learner/sessions/upcoming")
    public ApiResponse<List<SessionDetail>> upcomingSessions(
            @AuthenticationPrincipal LmsUserDetails principal) {
        requireAuth(principal);
        List<SessionDetail> data = service.getUpcomingSessions(principal.getAccount().getId());
        return ApiResponse.of(data.isEmpty() ? "No upcoming sessions" : "Upcoming sessions loaded", data);
    }

    /** Currently running sessions, including standalone events. */
    @GetMapping("/api/learner/sessions/ongoing")
    public ApiResponse<List<SessionDetail>> ongoingSessions(
            @AuthenticationPrincipal LmsUserDetails principal) {
        requireAuth(principal);
        List<SessionDetail> data = service.getOngoingSessions(principal.getAccount().getId());
        return ApiResponse.of(data.isEmpty() ? "No ongoing sessions" : "Ongoing sessions loaded", data);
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
     * Past sessions and events across both cohort and direct enrollments, ordered most recent first.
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
