package com.lms.session;

import com.lms.auth.LmsUserDetails;
import com.lms.common.ApiResponse;
import com.lms.session.LearnerSessionService.SessionDetail;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/learner/sessions")
public class LearnerSessionController {

    private final LearnerSessionService service;

    public LearnerSessionController(LearnerSessionService service) {
        this.service = service;
    }

    @GetMapping("/upcoming")
    public ApiResponse<List<SessionDetail>> upcomingSessions(
            @AuthenticationPrincipal LmsUserDetails principal) {
        if (principal == null) throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);
        if (!"LEARNER".equals(principal.getAccount().getRole().getCode()))
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only learners can view sessions");

        List<SessionDetail> data = service.getUpcomingSessions(principal.getAccount().getId());
        String message = data.isEmpty()
                ? "No upcoming sessions"
                : "You have " + data.size() + " upcoming session" + (data.size() == 1 ? "" : "s");
        return ApiResponse.of(message, data);
    }

    @GetMapping("/completed")
    public ApiResponse<List<SessionDetail>> completedSessions(
            @AuthenticationPrincipal LmsUserDetails principal) {
        if (principal == null) throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);
        if (!"LEARNER".equals(principal.getAccount().getRole().getCode()))
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only learners can view sessions");

        List<SessionDetail> data = service.getCompletedSessions(principal.getAccount().getId());
        String message = data.isEmpty()
                ? "No completed sessions"
                : "You have " + data.size() + " completed session" + (data.size() == 1 ? "" : "s");
        return ApiResponse.of(message, data);
    }

    @GetMapping("/{sessionId}")
    public ApiResponse<SessionDetail> sessionById(@PathVariable Long sessionId) {
        return ApiResponse.of("Session fetched successfully", service.getSessionById(sessionId));
    }
}
