package com.lms.learner;

import java.math.BigDecimal;
import java.util.List;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.Repository;

public interface EnrollmentRepository extends Repository<Enrollment, Long> {

    Enrollment save(Enrollment enrollment);

    // ── Existence checks ──────────────────────────────────────────────────────

    boolean existsByLearnerIdAndCourseId(Long learnerId, Long courseId);

    boolean existsByLearnerIdAndSessionId(Long learnerId, Long sessionId);

    // ── Enrolled cohorts for a learner ────────────────────────────────────────
    @Query(value = """
            SELECT e.enrollment_id, e.enrolled_at,
                   c.course_id, c.title, c.description, c.training_mode,
                   c.start_date, c.end_date, c.duration_hours, c.status, c.progress_status,
                   u.user_id   AS trainer_id,
                   u.full_name AS trainer_name,
                   u.email     AS trainer_email,
                   l.location_id,
                   l.location_name,
                   l.city_name
            FROM enrollments e
            JOIN courses   c ON c.course_id    = e.course_id
            JOIN users     u ON u.user_id      = c.trainer_id
            LEFT JOIN locations l ON l.location_id = c.location_id
            WHERE e.learner_id  = :learnerId
              AND e.course_id   IS NOT NULL
            ORDER BY e.enrolled_at DESC
            """, nativeQuery = true)
    List<EnrolledCourseRow> findEnrolledCoursesByLearnerId(Long learnerId);

    // ── Learning hours: sum across cohort enrollments ─────────────────────────
    @Query(value = """
            SELECT COALESCE(SUM(c.duration_hours), 0)
            FROM enrollments e
            JOIN courses c ON c.course_id = e.course_id
            WHERE e.learner_id = :learnerId
              AND e.course_id  IS NOT NULL
            """, nativeQuery = true)
    BigDecimal sumDurationHoursByLearnerId(Long learnerId);

    // ── Count of cohort enrollments ───────────────────────────────────────────
    @Query(value = """
            SELECT COUNT(*) FROM enrollments
            WHERE learner_id = :learnerId
              AND course_id  IS NOT NULL
            """, nativeQuery = true)
    long countByLearnerId(Long learnerId);

    // ── Upcoming sessions for dashboard (cohort + direct, next 10) ───────────
    @Query(value = """
            SELECT s.session_id,
                   s.course_id,
                   COALESCE(c.title, s.title) AS course_title,
                   s.title   AS session_title,
                   s.venue,
                   s.start_at,
                   s.end_at,
                   s.capacity
            FROM sessions s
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
              AND s.status   = 'SCHEDULED'
              AND s.start_at > NOW()
            ORDER BY s.start_at ASC
            LIMIT 10
            """, nativeQuery = true)
    List<UpcomingSessionRow> findUpcomingSessionsByLearnerId(Long learnerId);
}
