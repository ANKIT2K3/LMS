package com.lms.feedback;

import java.util.HashSet;
import java.util.List;
import java.util.Set;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.lms.auth.UserAccount;
import com.lms.feedback.FeedbackDtos.FeedbackRequest;
import com.lms.feedback.FeedbackDtos.LearnerFeedbackSession;
import com.lms.session.TrainingSession;
import com.lms.session.TrainingSessionRepository;

@Service
public class LearnerFeedbackService {
    private final TrainingSessionRepository sessions;
    private final SessionFeedbackRepository feedback;

    public LearnerFeedbackService(TrainingSessionRepository sessions, SessionFeedbackRepository feedback) {
        this.sessions = sessions;
        this.feedback = feedback;
    }

    @Transactional(readOnly = true)
    public List<LearnerFeedbackSession> sessionsForFeedback(UserAccount learner) {
        Set<Long> done = new HashSet<>(feedback.findSubmittedSessionIds(learner.getId()));
        return sessions.findFeedbackEligible(learner.getId()).stream()
                .map(s -> new LearnerFeedbackSession(s.getId(), s.getTitle(),
                        s.getCourse() == null ? null : s.getCourse().getTitle(),
                        s.getTrainingMode().name(), s.getStartAt(), s.getEndAt(), done.contains(s.getId())))
                .toList();
    }

    @Transactional
    public void submit(UserAccount learner, Long sessionId, FeedbackRequest request) {
        TrainingSession session = sessions.findById(sessionId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Session not found"));
        if (sessions.countFeedbackEligible(learner.getId(), sessionId) == 0) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                    "Feedback is open only to learners who attended a completed session");
        }
        if (feedback.existsBySession_IdAndLearnerId(sessionId, learner.getId())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "You have already submitted feedback for this session");
        }
        SessionFeedback f = SessionFeedback.create();
        f.setSession(session);
        f.setLearnerId(learner.getId());
        f.setRating(request.rating().shortValue());
        f.setComment(request.comment().trim());
        feedback.saveAndFlush(f);
    }
}