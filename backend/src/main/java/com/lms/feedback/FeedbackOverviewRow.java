package com.lms.feedback;

import java.time.Instant;

public record FeedbackOverviewRow(Long sessionId, String title, String courseTitle, Instant startAt,
                                  Long responses, Double averageRating) {
}
