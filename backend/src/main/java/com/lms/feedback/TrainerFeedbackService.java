package com.lms.feedback;

import java.util.ArrayList;
import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.lms.auth.UserAccount;
import com.lms.feedback.FeedbackDtos.FeedbackItem;
import com.lms.feedback.FeedbackDtos.FeedbackOverview;
import com.lms.feedback.FeedbackDtos.SessionFeedbackResponse;
import com.lms.session.TrainingSession;
import com.lms.session.TrainingSessionRepository;

/** What a trainer sees: ratings and comments for their own sessions. Never who wrote them. */
@Service
public class TrainerFeedbackService {
    private final SessionFeedbackRepository feedback;
    private final TrainingSessionRepository sessions;

    public TrainerFeedbackService(SessionFeedbackRepository feedback, TrainingSessionRepository sessions) {
        this.feedback = feedback;
        this.sessions = sessions;
    }

    @Transactional(readOnly = true)
    public FeedbackOverview overview(UserAccount trainer) {
        List<FeedbackOverviewRow> rows = feedback.overviewForTrainer(trainer.getId()).stream()
                .map(r -> new FeedbackOverviewRow(r.sessionId(), r.title(), r.courseTitle(), r.startAt(),
                        r.responses(), round(r.averageRating())))
                .toList();
        long total = rows.stream().mapToLong(FeedbackOverviewRow::responses).sum();
        double weighted = rows.stream().mapToDouble(r -> r.averageRating() * r.responses()).sum();
        return new FeedbackOverview(total, total == 0 ? null : round(weighted / total), rows);
    }

    @Transactional(readOnly = true)
    public SessionFeedbackResponse forSession(UserAccount trainer, Long sessionId) {
        TrainingSession session = sessions.findByIdAndTrainerId(sessionId, trainer.getId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Session not found"));
        List<SessionFeedback> all = feedback.findBySession_IdOrderByUpdatedAtDescIdDesc(sessionId);

        long[] counts = new long[5];          // index 0 = 1 star ... index 4 = 5 stars
        List<FeedbackItem> items = new ArrayList<>();
        double sum = 0;
        for (SessionFeedback f : all) {
            int rating = f.getRating();
            counts[rating - 1]++;
            sum += rating;
            items.add(new FeedbackItem(rating, f.getComment(), f.getUpdatedAt()));
        }
        List<Long> distribution = new ArrayList<>();
        for (long c : counts) {
            distribution.add(c);
        }
        return new SessionFeedbackResponse(session.getId(), session.getTitle(), all.size(),
                all.isEmpty() ? null : round(sum / all.size()), distribution, items);
    }

    private static Double round(Double value) {
        return value == null ? null : Math.round(value * 100.0) / 100.0;
    }
}
