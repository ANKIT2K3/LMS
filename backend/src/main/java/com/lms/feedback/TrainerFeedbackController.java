package com.lms.feedback;

import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.lms.feedback.FeedbackDtos.FeedbackOverview;
import com.lms.feedback.FeedbackDtos.SessionFeedbackResponse;
import com.lms.trainer.CurrentTrainer;

@RestController
@RequestMapping("/api/trainer")
public class TrainerFeedbackController {
    private final TrainerFeedbackService service;
    private final CurrentTrainer currentTrainer;

    public TrainerFeedbackController(TrainerFeedbackService service, CurrentTrainer currentTrainer) {
        this.service = service;
        this.currentTrainer = currentTrainer;
    }

    @GetMapping("/feedback")
    public FeedbackOverview overview(Authentication authentication) {
        return service.overview(currentTrainer.require(authentication));
    }

    @GetMapping("/sessions/{sessionId}/feedback")
    public SessionFeedbackResponse forSession(@PathVariable Long sessionId, Authentication authentication) {
        return service.forSession(currentTrainer.require(authentication), sessionId);
    }
}
