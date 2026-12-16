package com.lms.enrollment;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.Repository;
import org.springframework.data.repository.query.Param;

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

    boolean existsByCourse_IdAndLearner_Id(Long courseId, Long learnerId);

    boolean existsBySession_IdAndLearner_Id(Long sessionId, Long learnerId);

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
}
