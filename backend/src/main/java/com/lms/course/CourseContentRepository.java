package com.lms.course;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.Repository;
import org.springframework.data.repository.query.Param;

public interface CourseContentRepository extends Repository<CourseContent, Long> {
    CourseContent saveAndFlush(CourseContent content);

    void delete(CourseContent content);

    Optional<CourseContent> findByIdAndCourse_Id(Long id, Long courseId);

    List<CourseContent> findByCourse_IdOrderBySequenceNoAscIdAsc(Long courseId);

    long countByCourse_Id(Long courseId);

    @Query("SELECT COALESCE(MAX(c.sequenceNo), 0) FROM CourseContent c WHERE c.course.id = :courseId")
    int maxSequence(@Param("courseId") Long courseId);
}
