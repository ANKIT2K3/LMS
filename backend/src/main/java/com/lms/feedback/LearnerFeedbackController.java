package com.lms.feedback;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.lms.feedback.FeedbackDtos.FeedbackRequest;
import com.lms.feedback.FeedbackDtos.LearnerFeedbackSession;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/learner/feedback")
public class LearnerFeedbackController {
    private final LearnerFeedbackService service;
    private final CurrentLearner currentLearner;

    public LearnerFeedbackController(LearnerFeedbackService service, CurrentLearner currentLearner) {
        this.service = service;
        this.currentLearner = currentLearner;
    }

    /** Completed sessions the learner attended, each flagged with whether feedback was already given. */
    @GetMapping("/sessions")
    public List<LearnerFeedbackSession> sessions(Authentication authentication) {
        return service.sessionsForFeedback(currentLearner.require(authentication));
    }

    @PostMapping("/sessions/{sessionId}")
    public ResponseEntity<Void> submit(@PathVariable Long sessionId, @Valid @RequestBody FeedbackRequest request,
                                       Authentication authentication) {
        service.submit(currentLearner.require(authentication), sessionId, request);
        return ResponseEntity.status(HttpStatus.CREATED).build();
    }
}