package com.lms.learner;

import java.math.BigDecimal;
import java.util.List;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.Repository;

public interface EnrollmentRepository extends Repository<Enrollment, Long> {

    boolean existsByLearnerIdAndCourseId(Long learnerId, Long courseId);

    Enrollment save(Enrollment enrollment);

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
            JOIN courses   c ON c.course_id   = e.course_id
            JOIN users     u ON u.user_id      = c.trainer_id
            LEFT JOIN locations l ON l.location_id = c.location_id
            WHERE e.learner_id = :learnerId
            ORDER BY e.enrolled_at DESC
            """, nativeQuery = true)
    List<EnrolledCourseRow> findEnrolledCoursesByLearnerId(Long learnerId);

    /** Total learning hours across all enrolled courses (null-safe). */
    @Query(value = """
            SELECT COALESCE(SUM(c.duration_hours), 0)
            FROM enrollments e
            JOIN courses c ON c.course_id = e.course_id
            WHERE e.learner_id = :learnerId
            """, nativeQuery = true)
    BigDecimal sumDurationHoursByLearnerId(Long learnerId);

    /** Count of enrolled courses. */
    @Query(value = "SELECT COUNT(*) FROM enrollments WHERE learner_id = :learnerId",
           nativeQuery = true)
    long countByLearnerId(Long learnerId);

    /**
     * Upcoming sessions (status = SCHEDULED, start_at in the future) for all
     * courses the learner is enrolled in. Limited to the next 10.
     */
    @Query(value = """
            SELECT s.session_id, s.course_id, c.title AS course_title,
                   s.title AS session_title, s.venue,
                   s.start_at, s.end_at, s.capacity
            FROM enrollments e
            JOIN courses  c ON c.course_id  = e.course_id
            JOIN sessions s ON s.course_id  = e.course_id
            WHERE e.learner_id = :learnerId
              AND s.status     = 'SCHEDULED'
              AND s.start_at   > NOW()
            ORDER BY s.start_at ASC
            LIMIT 10
            """, nativeQuery = true)
    List<UpcomingSessionRow> findUpcomingSessionsByLearnerId(Long learnerId);
}
