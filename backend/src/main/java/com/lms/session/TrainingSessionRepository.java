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

    @EntityGraph(attributePaths = {"course", "location"})
    Optional<TrainingSession> findByIdAndTrainerId(Long id, Long trainerId);

    @EntityGraph(attributePaths = {"course", "location"})
    List<TrainingSession> findDetailedByTrainerIdOrderByStartAtAscIdAsc(Long trainerId);

    @EntityGraph(attributePaths = {"course", "location"})
    List<TrainingSession> findByCourse_IdOrderByStartAtAscIdAsc(Long courseId);

    // ----- events (course_id IS NULL) -----

    @EntityGraph(attributePaths = {"location"})
    List<TrainingSession> findByCourseIsNullAndTrainerIdOrderByStartAtAscIdAsc(Long trainerId);

    @EntityGraph(attributePaths = {"location"})
    Optional<TrainingSession> findByIdAndTrainerIdAndCourseIsNull(Long id, Long trainerId);

    void delete(TrainingSession session);

    @Query("""
            SELECT new com.lms.session.SessionStatusCount(s.status, COUNT(s))
            FROM TrainingSession s WHERE s.course IS NULL AND s.trainerId = :trainerId GROUP BY s.status
            """)
    List<SessionStatusCount> eventStatusCounts(@Param("trainerId") Long trainerId);

    // ----- schedule -----

    @EntityGraph(attributePaths = {"course", "location"})
    @Query("""
            SELECT s FROM TrainingSession s
            WHERE s.trainerId = :trainerId AND s.startAt >= :from AND s.status = com.lms.session.SessionStatus.SCHEDULED
            ORDER BY s.startAt, s.id
            """)
    List<TrainingSession> findUpcoming(@Param("trainerId") Long trainerId, @Param("from") Instant from,
                                       Pageable pageable);

    @Query("""
            SELECT COUNT(s) FROM TrainingSession s
            WHERE s.trainerId = :trainerId AND s.status = com.lms.session.SessionStatus.SCHEDULED
              AND s.startAt < :end AND s.endAt > :start AND s.id <> :excludeId
            """)
    long countOverlapping(@Param("trainerId") Long trainerId, @Param("start") Instant start,
                          @Param("end") Instant end, @Param("excludeId") Long excludeId);

    long countByCourse_Id(Long courseId);

        Optional<TrainingSession> findById(Long id);

    /** Completed sessions the learner attended: enrolled in the cohort (or event) and checked in. */
    @EntityGraph(attributePaths = {"course"})
    @Query("""
            SELECT s FROM TrainingSession s
            WHERE s.status = com.lms.session.SessionStatus.COMPLETED
              AND (EXISTS (SELECT 1 FROM Enrollment e
                           WHERE e.learner.id = :learnerId AND e.course = s.course
                             AND e.progressStatus <> com.lms.enrollment.ProgressStatus.NOT_STARTED)
                OR EXISTS (SELECT 1 FROM Enrollment e2
                           WHERE e2.learner.id = :learnerId AND e2.session = s
                             AND e2.progressStatus <> com.lms.enrollment.ProgressStatus.NOT_STARTED))
            ORDER BY s.endAt DESC, s.id DESC
            """)
    List<TrainingSession> findFeedbackEligible(@Param("learnerId") Long learnerId);

    @Query("""
            SELECT COUNT(s) FROM TrainingSession s
            WHERE s.id = :sessionId AND s.status = com.lms.session.SessionStatus.COMPLETED
              AND (EXISTS (SELECT 1 FROM Enrollment e
                           WHERE e.learner.id = :learnerId AND e.course = s.course
                             AND e.progressStatus <> com.lms.enrollment.ProgressStatus.NOT_STARTED)
                OR EXISTS (SELECT 1 FROM Enrollment e2
                           WHERE e2.learner.id = :learnerId AND e2.session = s
                             AND e2.progressStatus <> com.lms.enrollment.ProgressStatus.NOT_STARTED))
            """)
    long countFeedbackEligible(@Param("learnerId") Long learnerId, @Param("sessionId") Long sessionId);
    // ── PUBLIC: All sessions (cohort sessions + events combined) ─────────────
    @Query(value = """
            SELECT s.session_id,
                   s.title AS session_title, s.description AS session_description,
                   s.venue, s.meeting_url, s.start_at, s.end_at, s.capacity,
                   s.status AS session_status, s.training_mode AS session_training_mode,
                   s.progress_status AS session_progress_status,
                   s.duration_hours AS session_duration_hours,
                   u.user_id AS trainer_id, u.full_name AS trainer_name, u.email AS trainer_email,
                   l.location_id, l.location_name, l.city_name,
                   c.course_id AS cohort_id, c.title AS cohort_title,
                   c.description AS cohort_description, c.start_date AS cohort_start_date,
                   c.end_date AS cohort_end_date, c.duration_hours AS cohort_duration_hours,
                   c.status AS cohort_status, c.progress_status AS cohort_progress_status
            FROM sessions s
            JOIN users u ON u.user_id = s.trainer_id
            LEFT JOIN locations l ON l.location_id = s.location_id
            LEFT JOIN courses c ON c.course_id = s.course_id
            ORDER BY s.start_at ASC, s.session_id ASC
            """, nativeQuery = true)
    List<SessionDetailRow> findAllSessions();

    // ── PUBLIC: All events — standalone sessions not linked to any cohort ─────
    @Query(value = """
            SELECT s.session_id,
                   s.title AS session_title, s.description AS session_description,
                   s.venue, s.meeting_url, s.start_at, s.end_at, s.capacity,
                   s.status AS session_status, s.training_mode AS session_training_mode,
                   s.progress_status AS session_progress_status,
                   s.duration_hours AS session_duration_hours,
                   u.user_id AS trainer_id, u.full_name AS trainer_name, u.email AS trainer_email,
                   l.location_id, l.location_name, l.city_name,
                   NULL::bigint AS cohort_id, NULL::text AS cohort_title,
                   NULL::text AS cohort_description, NULL::date AS cohort_start_date,
                   NULL::date AS cohort_end_date, NULL::numeric AS cohort_duration_hours,
                   NULL::text AS cohort_status, NULL::text AS cohort_progress_status
            FROM sessions s
            JOIN users u ON u.user_id = s.trainer_id
            LEFT JOIN locations l ON l.location_id = s.location_id
            WHERE s.course_id IS NULL
            ORDER BY s.start_at ASC, s.session_id ASC
            """, nativeQuery = true)
    List<SessionDetailRow> findAllEvents();

    // ── PUBLIC: Single session or event by ID ─────────────────────────────────
    @Query(value = """
            SELECT s.session_id,
                   s.title AS session_title, s.description AS session_description,
                   s.venue, s.meeting_url, s.start_at, s.end_at, s.capacity,
                   s.status AS session_status, s.training_mode AS session_training_mode,
                   s.progress_status AS session_progress_status,
                   s.duration_hours AS session_duration_hours,
                   u.user_id AS trainer_id, u.full_name AS trainer_name, u.email AS trainer_email,
                   l.location_id, l.location_name, l.city_name,
                   c.course_id AS cohort_id, c.title AS cohort_title,
                   c.description AS cohort_description, c.start_date AS cohort_start_date,
                   c.end_date AS cohort_end_date, c.duration_hours AS cohort_duration_hours,
                   c.status AS cohort_status, c.progress_status AS cohort_progress_status
            FROM sessions s
            JOIN users u ON u.user_id = s.trainer_id
            LEFT JOIN locations l ON l.location_id = s.location_id
            LEFT JOIN courses c ON c.course_id = s.course_id
            WHERE s.session_id = :sessionId
            """, nativeQuery = true)
    Optional<SessionDetailRow> findSessionDetailById(Long sessionId);

    // ── PUBLIC: All sessions belonging to a cohort ────────────────────────────
    @Query(value = """
            SELECT s.session_id,
                   s.title AS session_title, s.description AS session_description,
                   s.venue, s.meeting_url, s.start_at, s.end_at, s.capacity,
                   s.status AS session_status, s.training_mode AS session_training_mode,
                   s.progress_status AS session_progress_status,
                   s.duration_hours AS session_duration_hours,
                   u.user_id AS trainer_id, u.full_name AS trainer_name, u.email AS trainer_email,
                   l.location_id, l.location_name, l.city_name,
                   c.course_id AS cohort_id, c.title AS cohort_title,
                   c.description AS cohort_description, c.start_date AS cohort_start_date,
                   c.end_date AS cohort_end_date, c.duration_hours AS cohort_duration_hours,
                   c.status AS cohort_status, c.progress_status AS cohort_progress_status
            FROM sessions s
            JOIN users u ON u.user_id = s.trainer_id
            LEFT JOIN locations l ON l.location_id = s.location_id
            LEFT JOIN courses c ON c.course_id = s.course_id
            WHERE s.course_id = :cohortId
            ORDER BY s.start_at ASC, s.session_id ASC
            """, nativeQuery = true)
    List<SessionDetailRow> findSessionsByCohortId(Long cohortId);

    // ── LEARNER: All events directly enrolled in (session_id enrollment, course_id IS NULL) ─
    @Query(value = """
            SELECT s.session_id,
                   s.title AS session_title, s.description AS session_description,
                   s.venue, s.meeting_url, s.start_at, s.end_at, s.capacity,
                   s.status AS session_status, s.training_mode AS session_training_mode,
                   s.progress_status AS session_progress_status,
                   s.duration_hours AS session_duration_hours,
                   u.user_id AS trainer_id, u.full_name AS trainer_name, u.email AS trainer_email,
                   l.location_id, l.location_name, l.city_name,
                   NULL::bigint AS cohort_id, NULL::text AS cohort_title,
                   NULL::text AS cohort_description, NULL::date AS cohort_start_date,
                   NULL::date AS cohort_end_date, NULL::numeric AS cohort_duration_hours,
                   NULL::text AS cohort_status, NULL::text AS cohort_progress_status
            FROM sessions s
            JOIN users u ON u.user_id = s.trainer_id
            LEFT JOIN locations l ON l.location_id = s.location_id
            WHERE s.course_id IS NULL
              AND s.session_id IN (
                  SELECT e.session_id FROM enrollments e
                  WHERE e.learner_id = :learnerId AND e.session_id IS NOT NULL
              )
            ORDER BY s.start_at ASC, s.session_id ASC
            """, nativeQuery = true)
    List<SessionDetailRow> findEnrolledEventsForLearner(Long learnerId);

    // ── LEARNER: Upcoming events (standalone, SCHEDULED, future, direct enroll) ─
    @Query(value = """
            SELECT s.session_id,
                   s.title AS session_title, s.description AS session_description,
                   s.venue, s.meeting_url, s.start_at, s.end_at, s.capacity,
                   s.status AS session_status, s.training_mode AS session_training_mode,
                   s.progress_status AS session_progress_status,
                   s.duration_hours AS session_duration_hours,
                   u.user_id AS trainer_id, u.full_name AS trainer_name, u.email AS trainer_email,
                   l.location_id, l.location_name, l.city_name,
                   NULL::bigint AS cohort_id, NULL::text AS cohort_title,
                   NULL::text AS cohort_description, NULL::date AS cohort_start_date,
                   NULL::date AS cohort_end_date, NULL::numeric AS cohort_duration_hours,
                   NULL::text AS cohort_status, NULL::text AS cohort_progress_status
            FROM sessions s
            JOIN users u ON u.user_id = s.trainer_id
            LEFT JOIN locations l ON l.location_id = s.location_id
            WHERE s.course_id IS NULL
              AND s.session_id IN (
                  SELECT e.session_id FROM enrollments e
                  WHERE e.learner_id = :learnerId AND e.session_id IS NOT NULL
              )
              AND s.status = 'SCHEDULED' AND s.start_at > NOW()
            ORDER BY s.start_at ASC, s.session_id ASC
            """, nativeQuery = true)
    List<SessionDetailRow> findUpcomingEventsForLearner(Long learnerId);

    // ── LEARNER: Upcoming cohort sessions (from cohort enrollments) ───────────
    @Query(value = """
            SELECT s.session_id,
                   s.title AS session_title, s.description AS session_description,
                   s.venue, s.meeting_url, s.start_at, s.end_at, s.capacity,
                   s.status AS session_status, s.training_mode AS session_training_mode,
                   s.progress_status AS session_progress_status,
                   s.duration_hours AS session_duration_hours,
                   u.user_id AS trainer_id, u.full_name AS trainer_name, u.email AS trainer_email,
                   l.location_id, l.location_name, l.city_name,
                   c.course_id AS cohort_id, c.title AS cohort_title,
                   c.description AS cohort_description, c.start_date AS cohort_start_date,
                   c.end_date AS cohort_end_date, c.duration_hours AS cohort_duration_hours,
                   c.status AS cohort_status, c.progress_status AS cohort_progress_status
            FROM sessions s
            JOIN users u ON u.user_id = s.trainer_id
            LEFT JOIN locations l ON l.location_id = s.location_id
            JOIN courses c ON c.course_id = s.course_id
            WHERE s.course_id IN (
                SELECT e.course_id FROM enrollments e
                WHERE e.learner_id = :learnerId AND e.course_id IS NOT NULL
            )
              AND s.status = 'SCHEDULED' AND s.start_at > NOW()
            ORDER BY s.start_at ASC, s.session_id ASC
            """, nativeQuery = true)
    List<SessionDetailRow> findUpcomingCohortSessionsForLearner(Long learnerId);

    // ── LEARNER: Session history — all past (direct events + cohort sessions) ──
    @Query(value = """
            SELECT s.session_id,
                   s.title AS session_title, s.description AS session_description,
                   s.venue, s.meeting_url, s.start_at, s.end_at, s.capacity,
                   s.status AS session_status, s.training_mode AS session_training_mode,
                   s.progress_status AS session_progress_status,
                   s.duration_hours AS session_duration_hours,
                   u.user_id AS trainer_id, u.full_name AS trainer_name, u.email AS trainer_email,
                   l.location_id, l.location_name, l.city_name,
                   c.course_id AS cohort_id, c.title AS cohort_title,
                   c.description AS cohort_description, c.start_date AS cohort_start_date,
                   c.end_date AS cohort_end_date, c.duration_hours AS cohort_duration_hours,
                   c.status AS cohort_status, c.progress_status AS cohort_progress_status
            FROM sessions s
            JOIN users u ON u.user_id = s.trainer_id
            LEFT JOIN locations l ON l.location_id = s.location_id
            LEFT JOIN courses c ON c.course_id = s.course_id
            WHERE (
                s.session_id IN (
                    SELECT e.session_id FROM enrollments e
                    WHERE e.learner_id = :learnerId AND e.session_id IS NOT NULL
                )
                OR s.course_id IN (
                    SELECT e.course_id FROM enrollments e
                    WHERE e.learner_id = :learnerId AND e.course_id IS NOT NULL
                )
            )
              AND s.start_at < NOW()
            ORDER BY s.start_at DESC, s.session_id DESC
            """, nativeQuery = true)
    List<SessionDetailRow> findSessionHistoryForLearner(Long learnerId);

    // ── LEARNER: Completed sessions/events (direct + cohort) ──────────────────
    @Query(value = """
            SELECT s.session_id,
                   s.title AS session_title, s.description AS session_description,
                   s.venue, s.meeting_url, s.start_at, s.end_at, s.capacity,
                   s.status AS session_status, s.training_mode AS session_training_mode,
                   s.progress_status AS session_progress_status,
                   s.duration_hours AS session_duration_hours,
                   u.user_id AS trainer_id, u.full_name AS trainer_name, u.email AS trainer_email,
                   l.location_id, l.location_name, l.city_name,
                   c.course_id AS cohort_id, c.title AS cohort_title,
                   c.description AS cohort_description, c.start_date AS cohort_start_date,
                   c.end_date AS cohort_end_date, c.duration_hours AS cohort_duration_hours,
                   c.status AS cohort_status, c.progress_status AS cohort_progress_status
            FROM sessions s
            JOIN users u ON u.user_id = s.trainer_id
            LEFT JOIN locations l ON l.location_id = s.location_id
            LEFT JOIN courses c ON c.course_id = s.course_id
            WHERE (
                s.session_id IN (
                    SELECT e.session_id FROM enrollments e
                    WHERE e.learner_id = :learnerId AND e.session_id IS NOT NULL
                )
                OR s.course_id IN (
                    SELECT e.course_id FROM enrollments e
                    WHERE e.learner_id = :learnerId AND e.course_id IS NOT NULL
                )
            )
              AND s.status = 'COMPLETED'
            ORDER BY s.start_at DESC, s.session_id DESC
            """, nativeQuery = true)
    List<SessionDetailRow> findCompletedSessionsForLearner(Long learnerId);
}
