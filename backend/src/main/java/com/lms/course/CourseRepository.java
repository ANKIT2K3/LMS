package com.lms.course;

import java.util.List;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.Repository;

public interface CourseRepository extends Repository<Course, Long> {
    @Query(value = """
            SELECT c.course_id, c.title, c.description, c.start_date, c.end_date
            FROM courses c
            JOIN lookups l ON l.lookup_id = c.status_id
            JOIN lookup_types t ON t.lookup_type_id = l.lookup_type_id
            WHERE t.type_code = 'COURSE_STATUS' AND l.lookup_code = 'PUBLISHED'
            ORDER BY c.title, c.course_id
            """, nativeQuery = true)
    List<Course> findPublishedCourses();

    @Query(value = """
            SELECT COUNT(*) > 0
            FROM courses c
            JOIN lookups l ON l.lookup_id = c.status_id
            JOIN lookup_types t ON t.lookup_type_id = l.lookup_type_id
            WHERE c.course_id = :courseId
              AND t.type_code = 'COURSE_STATUS' AND l.lookup_code = 'PUBLISHED'
            """, nativeQuery = true)
    boolean existsPublishedById(Long courseId);
}
