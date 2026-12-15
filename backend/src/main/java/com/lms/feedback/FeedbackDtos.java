package com.lms.feedback;

import java.time.Instant;
import java.util.List;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public final class FeedbackDtos {
    private FeedbackDtos() {
    }

    public record FeedbackRequest(
            @NotNull @Min(1) @Max(5) Integer rating,
            @NotBlank @Size(max = 2000) String comment) {
    }

    public record LearnerFeedbackSession(Long sessionId, String title, String courseTitle, String trainingMode,
                                         Instant startAt, Instant endAt, boolean submitted) {
    }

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