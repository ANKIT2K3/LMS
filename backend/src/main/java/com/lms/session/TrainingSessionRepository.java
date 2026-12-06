package com.lms.session;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.Repository;
import org.springframework.data.repository.query.Param;

public interface TrainingSessionRepository extends Repository<TrainingSession, Long> {
    List<TrainingSession> findByTrainerIdOrderByStartAtAscIdAsc(long trainerId);

    TrainingSession saveAndFlush(TrainingSession session);

    @EntityGraph(attributePaths = {"course"})
    Optional<TrainingSession> findByIdAndTrainerId(Long id, Long trainerId);

    @EntityGraph(attributePaths = {"course"})
    List<TrainingSession> findDetailedByTrainerIdOrderByStartAtAscIdAsc(Long trainerId);

    @EntityGraph(attributePaths = {"course"})
    List<TrainingSession> findByCourse_IdOrderByStartAtAscIdAsc(Long courseId);

    @EntityGraph(attributePaths = {"course"})
    @Query("""
            SELECT s FROM TrainingSession s
            WHERE s.trainerId = :trainerId AND s.startAt >= :from AND s.status = com.lms.session.SessionStatus.SCHEDULED
            ORDER BY s.startAt, s.id
            """)
    List<TrainingSession> findUpcoming(@Param("trainerId") Long trainerId, @Param("from") Instant from,
                                       Pageable pageable);

    /** Scheduled sessions of this trainer that overlap [start, end), ignoring the session with excludeId. */
    @Query("""
            SELECT COUNT(s) FROM TrainingSession s
            WHERE s.trainerId = :trainerId AND s.status = com.lms.session.SessionStatus.SCHEDULED
              AND s.startAt < :end AND s.endAt > :start AND s.id <> :excludeId
            """)
    long countOverlapping(@Param("trainerId") Long trainerId, @Param("start") Instant start,
                          @Param("end") Instant end, @Param("excludeId") Long excludeId);

    long countByCourse_Id(Long courseId);
}
