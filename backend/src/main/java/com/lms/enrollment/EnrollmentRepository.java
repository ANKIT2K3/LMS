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

    @EntityGraph(attributePaths = {"course", "learner"})
    Optional<Enrollment> findByIdAndCourse_Trainer_Id(Long id, Long trainerId);

    @EntityGraph(attributePaths = {"course", "learner"})
    List<Enrollment> findByCourse_Trainer_IdOrderByAssignedAtDescIdDesc(Long trainerId);

    @EntityGraph(attributePaths = {"course", "learner"})
    List<Enrollment> findByCourse_IdOrderByAssignedAtDescIdDesc(Long courseId);

    boolean existsByCourse_IdAndLearner_Id(Long courseId, Long learnerId);

    @Query("""
        SELECT new com.lms.enrollment.ProgressStatusCount(e.progressStatus, COUNT(e))
        FROM Enrollment e
        WHERE e.course.trainer.id = :trainerId
        GROUP BY e.progressStatus
        """)
List<ProgressStatusCount> progressCountsForTrainer(@Param("trainerId") Long trainerId);

    @Query("SELECT COUNT(DISTINCT e.learner.id) FROM Enrollment e WHERE e.course.trainer.id = :trainerId")
    long distinctLearnersForTrainer(@Param("trainerId") Long trainerId);

    @Query("""
        SELECT new com.lms.enrollment.CourseProgressCount(e.course.id, e.course.title,e.progressStatus, COUNT(e))
        FROM Enrollment e
        WHERE e.course.trainer.id = :trainerId
        GROUP BY e.course.id, e.course.title, e.progressStatus
        """)
List<CourseProgressCount> courseProgressForTrainer(@Param("trainerId") Long trainerId);
}
