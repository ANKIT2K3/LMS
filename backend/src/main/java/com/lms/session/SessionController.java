package com.lms.session;

import com.lms.auth.LmsUserDetails;
import com.lms.common.ApiResponse;
import com.lms.session.LearnerSessionService.EventDetail;
import com.lms.session.LearnerSessionService.SessionDetail;
import java.util.List;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestController;

/**
 * Public session and event endpoints — no auth required.
 *
 * Sessions  = cohort-linked sessions  → /api/sessions
 * Events    = standalone sessions     → /api/events
 */
@RestController
public class SessionController {

    private final LearnerSessionService service;

    public SessionController(LearnerSessionService service) {
        this.service = service;
    }

    /** GET /api/sessions — all cohort sessions + events combined */
    @GetMapping("/api/sessions")
    public ApiResponse<List<SessionDetail>> listAllSessions() {
        List<SessionDetail> data = service.getAllSessions();
        String message = data.isEmpty() ? "No sessions available"
                : data.size() + " session" + (data.size() == 1 ? "" : "s") + " found";
        return ApiResponse.of(message, data);
    }

    /** GET /api/sessions/{sessionId} — single session or event by ID */
    @GetMapping("/api/sessions/{sessionId}")
    public ApiResponse<SessionDetail> getSessionById(@PathVariable Long sessionId,
                                                       @AuthenticationPrincipal LmsUserDetails principal) {
        return ApiResponse.of("Session fetched successfully", service.getSessionById(sessionId, principal));
    }

    /** GET /api/events — all standalone events (not linked to any cohort) */
    @GetMapping("/api/events")
    public ApiResponse<List<EventDetail>> listAllEvents() {
        List<EventDetail> data = service.getAllEvents();
        String message = data.isEmpty() ? "No events available"
                : data.size() + " event" + (data.size() == 1 ? "" : "s") + " found";
        return ApiResponse.of(message, data);
    }

    /** GET /api/events/{eventId} — single event by ID */
    @GetMapping("/api/events/{eventId}")
    public ApiResponse<EventDetail> getEventById(@PathVariable Long eventId,
                                                   @AuthenticationPrincipal LmsUserDetails principal) {
        return ApiResponse.of("Event fetched successfully", service.getEventById(eventId, principal));
    }
}
