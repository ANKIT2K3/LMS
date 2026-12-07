package com.lms.session;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.Repository;

public interface TrainingSessionRepository extends Repository<TrainingSession, Long> {

    List<TrainingSession> findByTrainerIdOrderByStartAtAscIdAsc(long trainerId);

    // ── Upcoming sessions for a learner ──────────────────────────────────────
    @Query(value = """
            SELECT s.session_id,
                   s.title       AS session_title,
                   s.venue,
                   s.start_at,
                   s.end_at,
                   s.capacity,
                   s.status      AS session_status,
                   c.course_id,
                   c.title       AS course_title,
                   c.description AS course_description,
                   c.training_mode,
                   c.start_date  AS course_start_date,
                   c.end_date    AS course_end_date,
                   c.duration_hours,
                   c.status      AS course_status,
                   c.progress_status,
                   u.user_id     AS trainer_id,
                   u.full_name   AS trainer_name,
                   u.email       AS trainer_email,
                   l.location_id,
                   l.location_name,
                   l.city_name
            FROM sessions s
            JOIN courses     c ON c.course_id   = s.course_id
            JOIN users       u ON u.user_id     = s.trainer_id
            LEFT JOIN locations l ON l.location_id = c.location_id
            JOIN enrollments e ON e.course_id   = s.course_id
            WHERE e.learner_id = :learnerId
              AND s.status     = 'SCHEDULED'
              AND s.start_at   > NOW()
            ORDER BY s.start_at ASC, s.session_id ASC
            """, nativeQuery = true)
    List<SessionDetailRow> findUpcomingSessionsForLearner(Long learnerId);

    // ── Completed sessions for a learner ─────────────────────────────────────
    @Query(value = """
            SELECT s.session_id,
                   s.title       AS session_title,
                   s.venue,
                   s.start_at,
                   s.end_at,
                   s.capacity,
                   s.status      AS session_status,
                   c.course_id,
                   c.title       AS course_title,
                   c.description AS course_description,
                   c.training_mode,
                   c.start_date  AS course_start_date,
                   c.end_date    AS course_end_date,
                   c.duration_hours,
                   c.status      AS course_status,
                   c.progress_status,
                   u.user_id     AS trainer_id,
                   u.full_name   AS trainer_name,
                   u.email       AS trainer_email,
                   l.location_id,
                   l.location_name,
                   l.city_name
            FROM sessions s
            JOIN courses     c ON c.course_id   = s.course_id
            JOIN users       u ON u.user_id     = s.trainer_id
            LEFT JOIN locations l ON l.location_id = c.location_id
            JOIN enrollments e ON e.course_id   = s.course_id
            WHERE e.learner_id = :learnerId
              AND s.status     = 'COMPLETED'
            ORDER BY s.start_at DESC, s.session_id DESC
            """, nativeQuery = true)
    List<SessionDetailRow> findCompletedSessionsForLearner(Long learnerId);

    // ── Single session by ID ──────────────────────────────────────────────────
    @Query(value = """
            SELECT s.session_id,
                   s.title       AS session_title,
                   s.venue,
                   s.start_at,
                   s.end_at,
                   s.capacity,
                   s.status      AS session_status,
                   c.course_id,
                   c.title       AS course_title,
                   c.description AS course_description,
                   c.training_mode,
                   c.start_date  AS course_start_date,
                   c.end_date    AS course_end_date,
                   c.duration_hours,
                   c.status      AS course_status,
                   c.progress_status,
                   u.user_id     AS trainer_id,
                   u.full_name   AS trainer_name,
                   u.email       AS trainer_email,
                   l.location_id,
                   l.location_name,
                   l.city_name
            FROM sessions s
            JOIN courses     c ON c.course_id   = s.course_id
            JOIN users       u ON u.user_id     = s.trainer_id
            LEFT JOIN locations l ON l.location_id = c.location_id
            WHERE s.session_id = :sessionId
            """, nativeQuery = true)
    Optional<SessionDetailRow> findSessionDetailById(Long sessionId);

    // ── All sessions for a course ─────────────────────────────────────────────
    @Query(value = """
            SELECT s.session_id,
                   s.title       AS session_title,
                   s.venue,
                   s.start_at,
                   s.end_at,
                   s.capacity,
                   s.status      AS session_status,
                   c.course_id,
                   c.title       AS course_title,
                   c.description AS course_description,
                   c.training_mode,
                   c.start_date  AS course_start_date,
                   c.end_date    AS course_end_date,
                   c.duration_hours,
                   c.status      AS course_status,
                   c.progress_status,
                   u.user_id     AS trainer_id,
                   u.full_name   AS trainer_name,
                   u.email       AS trainer_email,
                   l.location_id,
                   l.location_name,
                   l.city_name
            FROM sessions s
            JOIN courses     c ON c.course_id   = s.course_id
            JOIN users       u ON u.user_id     = s.trainer_id
            LEFT JOIN locations l ON l.location_id = c.location_id
            WHERE s.course_id = :courseId
            ORDER BY s.start_at ASC, s.session_id ASC
            """, nativeQuery = true)
    List<SessionDetailRow> findSessionsByCourseId(Long courseId);
}
