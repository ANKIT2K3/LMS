package com.lms.course;

import java.util.List;
import java.util.Optional;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.Repository;
import org.springframework.data.repository.query.Param;

public interface CourseRepository extends Repository<Course, Long> {

    // ----- existing learner catalogue -----

    @Query(value = """
            SELECT c.* FROM courses c
            WHERE c.status = 'PUBLISHED'
            ORDER BY c.title, c.course_id
            """, nativeQuery = true)
    List<Course> findPublishedCourses();

    Course saveAndFlush(Course course);

    void delete(Course course);

    // ----- trainer side -----

    @EntityGraph(attributePaths = {"trainer", "location"})
    Optional<Course> findByIdAndTrainer_Id(Long id, Long trainerId);

    @EntityGraph(attributePaths = {"trainer", "location"})
    List<Course> findByTrainer_IdOrderByCreatedAtDescIdDesc(
            Long trainerId);

    @EntityGraph(attributePaths = {"trainer", "location"})
    List<Course> findByTrainer_IdAndStatusOrderByCreatedAtDescIdDesc(
            Long trainerId, CourseStatus status);

    @Query("""
            SELECT new com.lms.course.CourseStatusCount(
                c.status, COUNT(c))
            FROM Course c
            WHERE c.trainer.id = :trainerId
            GROUP BY c.status
            """)
    List<CourseStatusCount> statusCountsForTrainer(
            @Param("trainerId") Long trainerId);

    // ----- catalogue (learner side) -----

    @EntityGraph(attributePaths = {"trainer", "location"})
    Optional<Course> findByIdAndStatus(Long id, CourseStatus status);

    @EntityGraph(attributePaths = {"trainer", "location"})
    @Query("""
            SELECT c FROM Course c
            WHERE c.status = com.lms.course.CourseStatus.PUBLISHED
              AND (LOWER(c.title) LIKE :searchPattern ESCAPE '!'
                   OR LOWER(COALESCE(c.description, ''))
                       LIKE :searchPattern ESCAPE '!')
            """)
    Page<Course> searchPublished(
            @Param("searchPattern") String searchPattern,
            Pageable pageable);

    @EntityGraph(attributePaths = {"trainer", "location"})
    @Query("""
            SELECT c FROM Course c
            WHERE c.status = com.lms.course.CourseStatus.PUBLISHED
              AND c.trainingMode = :mode
              AND (LOWER(c.title) LIKE :searchPattern ESCAPE '!'
                   OR LOWER(COALESCE(c.description, ''))
                       LIKE :searchPattern ESCAPE '!')
            """)
    Page<Course> searchPublishedByMode(
            @Param("mode") TrainingMode mode,
            @Param("searchPattern") String searchPattern,
            Pageable pageable);

    // ----- course details from develop -----

    @Query(value = """
            SELECT c.course_id, c.title, c.description, c.training_mode,
                   c.start_date, c.end_date, c.duration_hours,
                   c.status, c.progress_status,
                   u.user_id AS trainer_id,
                   u.full_name AS trainer_name,
                   u.email AS trainer_email,
                   l.location_id,
                   l.location_name,
                   l.city_name
            FROM courses c
            JOIN users u ON u.user_id = c.trainer_id
            LEFT JOIN locations l ON l.location_id = c.location_id
            ORDER BY c.title, c.course_id
            """, nativeQuery = true)
    List<CourseDetailRow> findAllCourses();

    @Query("""
            SELECT COUNT(c) > 0 FROM Course c
            WHERE c.id = :courseId
              AND c.status = com.lms.course.CourseStatus.PUBLISHED
            """)
    boolean existsPublishedById(
            @Param("courseId") Long courseId);

    @Query(value = """
            SELECT c.course_id, c.title, c.description, c.training_mode,
                   c.start_date, c.end_date, c.duration_hours,
                   c.status, c.progress_status,
                   u.user_id AS trainer_id,
                   u.full_name AS trainer_name,
                   u.email AS trainer_email,
                   l.location_id,
                   l.location_name,
                   l.city_name
            FROM courses c
            JOIN users u ON u.user_id = c.trainer_id
            LEFT JOIN locations l ON l.location_id = c.location_id
            WHERE c.course_id = :courseId
            """, nativeQuery = true)
    Optional<CourseDetailRow> findCourseById(
            @Param("courseId") Long courseId);
}