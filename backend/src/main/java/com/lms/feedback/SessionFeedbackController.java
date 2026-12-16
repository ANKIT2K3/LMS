package com.lms.feedback;

import com.lms.auth.LmsUserDetails;
import com.lms.common.ApiResponse;
import com.lms.learner.EnrollmentRepository;
import com.lms.session.TrainingSessionRepository;
import java.util.List;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
public class SessionFeedbackController {
    private final SessionFeedbackRepository feedback;
    private final EnrollmentRepository enrollments;
    private final TrainingSessionRepository sessions;

    public SessionFeedbackController(SessionFeedbackRepository feedback, EnrollmentRepository enrollments,
                                     TrainingSessionRepository sessions) {
        this.feedback = feedback;
        this.enrollments = enrollments;
        this.sessions = sessions;
    }

    @GetMapping("/api/learner/feedback/session-ids")
    @Transactional(readOnly = true)
    public ApiResponse<List<Long>> submittedSessionIds(
            @AuthenticationPrincipal LmsUserDetails principal) {
        List<Long> data = feedback.findSubmittedSessionIdsByLearnerId(principal.getAccount().getId());
        return ApiResponse.of("Submitted feedback sessions loaded", data);
    }

    @GetMapping("/api/learner/sessions/{sessionId}/feedback")
    @Transactional(readOnly = true)
    public ApiResponse<FeedbackResponse> get(@PathVariable Long sessionId,
                                             @AuthenticationPrincipal LmsUserDetails principal) {
        Long learnerId = principal.getAccount().getId();
        var session = sessions.findSessionDetailById(sessionId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Session not found"));
        boolean direct = enrollments.existsByLearner_IdAndSession_Id(learnerId, sessionId);
        boolean cohort = session.getCohort_id() != null
                && enrollments.existsByLearner_IdAndCourse_Id(learnerId, session.getCohort_id());
        if (!direct && !cohort) throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You must be enrolled in this session to view feedback");
        FeedbackResponse data = feedback.findViewBySessionIdAndLearnerId(sessionId, learnerId)
                .map(item -> new FeedbackResponse(item.getRating(), item.getComment())).orElse(null);
        return ApiResponse.of(data == null ? "No feedback submitted" : "Feedback fetched successfully", data);
    }

    public record FeedbackResponse(short rating, String comment) {}

    @PostMapping("/api/learner/sessions/{sessionId}/feedback")
    @Transactional
    public ApiResponse<Void> submit(@PathVariable Long sessionId, @Valid @RequestBody FeedbackRequest request,
                                    @AuthenticationPrincipal LmsUserDetails principal) {
        Long learnerId = principal.getAccount().getId();
        var session = sessions.findSessionDetailById(sessionId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Session not found"));
        boolean direct = enrollments.existsByLearner_IdAndSession_Id(learnerId, sessionId);
        boolean cohort = session.getCohort_id() != null
                && enrollments.existsByLearner_IdAndCourse_Id(learnerId, session.getCohort_id());
        if (!direct && !cohort) throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You must be enrolled in this session to submit feedback");
        if (feedback.existsBySessionIdAndLearnerId(sessionId, learnerId))
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Feedback has already been submitted for this session");
        String comment = request.comment().trim();
        if (comment.isEmpty()) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Comment is required");
        feedback.save(new SessionFeedback(sessionId, learnerId, request.rating(), comment));
        return ApiResponse.of("Feedback submitted successfully", null);
    }

    public record FeedbackRequest(@Min(1) @Max(5) short rating, @NotBlank @Size(max = 1000) String comment) {}
}
