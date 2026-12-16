package com.lms.feedback;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.Repository;
import org.springframework.data.repository.query.Param;

public interface SessionFeedbackRepository
        extends Repository<SessionFeedback, Long> {

    SessionFeedback save(SessionFeedback feedback);

    SessionFeedback saveAndFlush(SessionFeedback feedback);

    boolean existsBySession_IdAndLearnerId(
            Long sessionId, Long learnerId);

    // Compatibility with existing develop services
    default boolean existsBySessionIdAndLearnerId(
            Long sessionId, Long learnerId) {
        return existsBySession_IdAndLearnerId(sessionId, learnerId);
    }

    /** IDs of the sessions this learner has already reviewed. */
    @Query("""
            SELECT f.session.id
            FROM SessionFeedback f
            WHERE f.learnerId = :learnerId
            """)
    List<Long> findSubmittedSessionIds(
            @Param("learnerId") Long learnerId);

    List<SessionFeedback> findBySession_IdOrderByUpdatedAtDescIdDesc(
            Long sessionId);

    // ----- Trainer feedback overview -----

    @Query("""
            SELECT new com.lms.feedback.FeedbackOverviewRow(
                s.id, s.title, c.title, s.startAt,
                COUNT(f), AVG(f.rating))
            FROM SessionFeedback f
            JOIN f.session s
            LEFT JOIN s.course c
            WHERE s.trainerId = :trainerId
            GROUP BY s.id, s.title, c.title, s.startAt
            ORDER BY s.startAt DESC
            """)
    List<FeedbackOverviewRow> overviewForTrainer(
            @Param("trainerId") Long trainerId);

    // ----- Learner feedback -----

    @Query(value = """
            SELECT rating, comment
            FROM session_feedback
            WHERE session_id = :sessionId
              AND learner_id = :learnerId
            """, nativeQuery = true)
    Optional<FeedbackView> findViewBySessionIdAndLearnerId(
            @Param("sessionId") Long sessionId,
            @Param("learnerId") Long learnerId);

    interface FeedbackView {
        short getRating();
        String getComment();
    }
}