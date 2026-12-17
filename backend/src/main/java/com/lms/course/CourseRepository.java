package com.lms.course;

import jakarta.persistence.LockModeType;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.data.repository.Repository;

public interface CourseRepository extends Repository<Course, Long> {

    Course saveAndFlush(Course course);

    // ----- trainer side -----

    @EntityGraph(attributePaths = {"trainer", "location"})
    Optional<Course> findByIdAndTrainer_Id(Long id, Long trainerId);

    @EntityGraph(attributePaths = {"trainer", "location"})
    List<Course> findByTrainer_IdOrderByCreatedAtDescIdDesc(Long trainerId);

        void delete(Course course);

    @EntityGraph(attributePaths = {"trainer", "location"})
    List<Course> findByTrainer_IdAndStatusOrderByCreatedAtDescIdDesc(Long trainerId, CourseStatus status);

    @Query("""
        SELECT new com.lms.course.CourseStatusCount(c.status, COUNT(c))
        FROM Course c WHERE c.trainer.id = :trainerId GROUP BY c.status
        """)
List<CourseStatusCount> statusCountsForTrainer(@Param("trainerId") Long trainerId);

    @Query(value = """
            SELECT c.course_id, c.title, c.description, c.training_mode,
                   c.start_date, c.end_date, c.duration_hours, c.status, c.progress_status, c.capacity,
                   (SELECT COUNT(*) FROM enrollments e WHERE e.course_id = c.course_id) AS confirmed_registrations,
                   u.user_id   AS trainer_id,
                   u.full_name AS trainer_name,
                   u.email     AS trainer_email,
                   l.location_id,
                   l.location_name,
                   l.city_name
            FROM courses c
            JOIN users u ON u.user_id = c.trainer_id
            LEFT JOIN locations l ON l.location_id = c.location_id
            ORDER BY c.title, c.course_id
            """, nativeQuery = true)
    List<CourseDetailRow> findAllCourses();

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT c FROM Course c WHERE c.id = :id")
    Optional<Course> findForUpdate(@Param("id") Long id);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT c FROM Course c WHERE c.id = :id AND c.trainer.id = :trainerId")
    Optional<Course> findOwnedForUpdate(@Param("id") Long id, @Param("trainerId") Long trainerId);

    @Query(value = """
            SELECT c.course_id, c.title, c.description, c.training_mode,
                   c.start_date, c.end_date, c.duration_hours, c.status, c.progress_status, c.capacity,
                   (SELECT COUNT(*) FROM enrollments e WHERE e.course_id = c.course_id) AS confirmed_registrations,
                   u.user_id   AS trainer_id,
                   u.full_name AS trainer_name,
                   u.email     AS trainer_email,
                   l.location_id,
                   l.location_name,
                   l.city_name
            FROM courses c
            JOIN users u ON u.user_id = c.trainer_id
            LEFT JOIN locations l ON l.location_id = c.location_id
            WHERE c.course_id = :courseId
            """, nativeQuery = true)
    Optional<CourseDetailRow> findCourseById(Long courseId);
}
