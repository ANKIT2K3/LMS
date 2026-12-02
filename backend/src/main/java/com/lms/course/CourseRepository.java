package com.lms.course;

import java.util.List;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.Repository;

public interface CourseRepository extends Repository<Course, Long> {

    @Query("SELECT c FROM Course c ORDER BY c.title, c.id")
    List<Course> findAllCourses();

    @Query("SELECT c FROM Course c WHERE c.status = 'PUBLISHED' ORDER BY c.title, c.id")
    List<Course> findPublishedCourses();

    @Query("SELECT COUNT(c) > 0 FROM Course c WHERE c.id = :courseId AND c.status = 'PUBLISHED'")
    boolean existsPublishedById(Long courseId);
}
