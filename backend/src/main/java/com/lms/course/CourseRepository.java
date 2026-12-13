package com.lms.course;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.Repository;

public interface CourseRepository extends Repository<Course, Long> {

    @Query(value = """
            SELECT c.course_id, c.title, c.description, c.training_mode,
                   c.start_date, c.end_date, c.duration_hours, c.status, c.progress_status,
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

    @Query("SELECT COUNT(c) > 0 FROM Course c WHERE c.id = :courseId AND c.status = 'PUBLISHED'")
    boolean existsPublishedById(Long courseId);

    @Query(value = """
            SELECT c.course_id, c.title, c.description, c.training_mode,
                   c.start_date, c.end_date, c.duration_hours, c.status, c.progress_status,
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
