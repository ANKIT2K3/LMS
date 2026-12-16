package com.lms.feedback;

import java.time.Instant;
import java.util.List;

public final class FeedbackDtos {
    private FeedbackDtos() {}

    /** What a trainer sees. There is deliberately no learner field here. */
    public record FeedbackItem(int rating, String comment, Instant updatedAt) {
    }

    /** distribution has five counts: index 0 = how many gave 1 star ... index 4 = how many gave 5 stars. */
    public record SessionFeedbackResponse(Long sessionId, String title, long responses, Double averageRating,
                                          List<Long> distribution, List<FeedbackItem> comments) {
    }

    public record FeedbackOverview(long totalResponses, Double averageRating, List<FeedbackOverviewRow> sessions) {
    }
}