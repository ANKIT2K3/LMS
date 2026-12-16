package com.lms.feedback;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import lombok.Getter;

@Entity
@Getter
@Table(name = "session_feedback")
public class SessionFeedback {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "feedback_id") private Long id;
    @Column(name = "session_id", nullable = false) private Long sessionId;
    @Column(name = "learner_id", nullable = false) private Long learnerId;
    @Column(nullable = false) private short rating;
    @Column(nullable = false, columnDefinition = "text") private String comment;
    @Column(name = "created_at", nullable = false, updatable = false) private Instant createdAt;
    @Column(name = "updated_at", nullable = false) private Instant updatedAt;

    protected SessionFeedback() {}
    public SessionFeedback(Long sessionId, Long learnerId, short rating, String comment) {
        this.sessionId = sessionId;
        this.learnerId = learnerId;
        this.rating = rating;
        this.comment = comment;
        this.createdAt = Instant.now();
        this.updatedAt = this.createdAt;
    }
}
