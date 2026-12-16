package com.lms.learner;

import com.lms.enrollment.CourseProgressCount;
import com.lms.enrollment.ProgressStatusCount;
import java.math.BigDecimal;
import java.util.Optional;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.repository.query.Param;
import java.util.List;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.Repository;

public interface EnrollmentRepository extends Repository<Enrollment, Long> {

    Enrollment saveAndFlush(Enrollment enrollment);

    void delete(Enrollment enrollment);
    long countByCourse_Id(Long courseId);

    /** An enrollment in one of the trainer's cohorts OR in one of the trainer's events. */
    @EntityGraph(attributePaths = {"course", "session", "learner"})
    @Query("""
            SELECT e FROM Enrollment e LEFT JOIN e.course c LEFT JOIN e.session s
            WHERE e.id = :id AND (c.trainer.id = :trainerId OR s.trainerId = :trainerId)
            """)
    Optional<Enrollment> findOwned(@Param("id") Long id, @Param("trainerId") Long trainerId);

    @EntityGraph(attributePaths = {"course", "session", "learner"})
    @Query("""
            SELECT e FROM Enrollment e LEFT JOIN e.course c LEFT JOIN e.session s
            WHERE c.trainer.id = :trainerId OR s.trainerId = :trainerId
            ORDER BY e.enrolledAt DESC, e.id DESC
            """)
    List<Enrollment> findAllForTrainer(@Param("trainerId") Long trainerId);

    @EntityGraph(attributePaths = {"course", "session", "learner"})
    List<Enrollment> findByCourse_IdOrderByEnrolledAtDescIdDesc(Long courseId);

    @EntityGraph(attributePaths = {"course", "session", "learner"})
    List<Enrollment> findBySession_IdOrderByEnrolledAtDescIdDesc(Long sessionId);

    long countBySession_Id(Long sessionId);

    @Query("""
            SELECT new com.lms.enrollment.ProgressStatusCount(e.progressStatus, COUNT(e))
            FROM Enrollment e LEFT JOIN e.course c LEFT JOIN e.session s
            WHERE c.trainer.id = :trainerId OR s.trainerId = :trainerId
            GROUP BY e.progressStatus
            """)
    List<ProgressStatusCount> progressCountsForTrainer(@Param("trainerId") Long trainerId);

    @Query("""
            SELECT COUNT(DISTINCT e.learner.id)
            FROM Enrollment e LEFT JOIN e.course c LEFT JOIN e.session s
            WHERE c.trainer.id = :trainerId OR s.trainerId = :trainerId
            """)
    long distinctLearnersForTrainer(@Param("trainerId") Long trainerId);

    @Query("""
            SELECT new com.lms.enrollment.CourseProgressCount(c.id, c.title, e.progressStatus, COUNT(e))
            FROM Enrollment e JOIN e.course c
            WHERE c.trainer.id = :trainerId
            GROUP BY c.id, c.title, e.progressStatus
            """)
    List<CourseProgressCount> courseProgressForTrainer(@Param("trainerId") Long trainerId);

    @Query("""
            SELECT new com.lms.enrollment.CourseProgressCount(s.id, s.title, e.progressStatus, COUNT(e))
            FROM Enrollment e JOIN e.session s
            WHERE s.trainerId = :trainerId
            GROUP BY s.id, s.title, e.progressStatus
            """)
    List<CourseProgressCount> eventProgressForTrainer(@Param("trainerId") Long trainerId);

    // ── Existence checks ──────────────────────────────────────────────────────

    boolean existsByLearner_IdAndCourse_Id(Long learnerId, Long courseId);

    boolean existsByLearner_IdAndSession_Id(Long learnerId, Long sessionId);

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

    // ── Active enrolled sessions for My Trainings (cohort + direct) ───────────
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
              AND s.status NOT IN ('CANCELLED', 'COMPLETED')
              AND s.end_at > NOW()
            ORDER BY s.start_at ASC
            """, nativeQuery = true)
    List<UpcomingSessionRow> findUpcomingSessionsByLearnerId(Long learnerId);
}
