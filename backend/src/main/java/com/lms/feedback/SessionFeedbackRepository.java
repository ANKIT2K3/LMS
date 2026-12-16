package com.lms.feedback;

import java.util.List;
import java.util.Optional;
import org.springframework.data.repository.Repository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface SessionFeedbackRepository extends Repository<SessionFeedback, Long> {
    SessionFeedback save(SessionFeedback feedback);
    boolean existsBySessionIdAndLearnerId(Long sessionId, Long learnerId);

    @Query(value = "SELECT session_id FROM session_feedback WHERE learner_id = :learnerId", nativeQuery = true)
    List<Long> findSubmittedSessionIdsByLearnerId(@Param("learnerId") Long learnerId);

    @Query(value = "SELECT rating, comment FROM session_feedback WHERE session_id = :sessionId AND learner_id = :learnerId",
            nativeQuery = true)
    Optional<FeedbackView> findViewBySessionIdAndLearnerId(@Param("sessionId") Long sessionId,
                                                           @Param("learnerId") Long learnerId);

    List<SessionFeedback> findBySessionIdOrderByUpdatedAtDescIdDesc(Long sessionId);

    @Query("""
            SELECT new com.lms.feedback.FeedbackOverviewRow(s.id, s.title, c.title, s.startAt, COUNT(f), AVG(f.rating))
            FROM SessionFeedback f JOIN TrainingSession s ON s.id = f.sessionId LEFT JOIN s.course c
            WHERE s.trainerId = :trainerId
            GROUP BY s.id, s.title, c.title, s.startAt
            ORDER BY s.startAt DESC
            """)
    List<FeedbackOverviewRow> overviewForTrainer(@Param("trainerId") Long trainerId);

    interface FeedbackView {
        short getRating();
        String getComment();
    }
}
