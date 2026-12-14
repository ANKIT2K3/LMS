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

    /** Existing query used by LearnerCatalogService. Selects every column now that Course maps more of them. */
    @Query(value = """
           SELECT c.* FROM courses c WHERE c.status = 'PUBLISHED' ORDER BY c.title, c.course_id
            """, nativeQuery = true)
    List<Course> findPublishedCourses();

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

    // ----- catalogue (learner side) -----

    @EntityGraph(attributePaths = {"trainer", "location"})
    Optional<Course> findByIdAndStatus(Long id, CourseStatus status);

    /**
     * Published courses filtered by training mode and a title/description search.
     * Pass "%" as modePattern for any mode; searchPattern is a lower-cased LIKE pattern escaped with '!'.
     */
    @EntityGraph(attributePaths = {"trainer", "location"})
@Query("""
        SELECT c FROM Course c
        WHERE c.status = com.lms.course.CourseStatus.PUBLISHED
          AND (LOWER(c.title) LIKE :searchPattern ESCAPE '!'
               OR LOWER(COALESCE(c.description, '')) LIKE :searchPattern ESCAPE '!')
        """)
Page<Course> searchPublished(@Param("searchPattern") String searchPattern, Pageable pageable);

@EntityGraph(attributePaths = {"trainer", "location"})
@Query("""
        SELECT c FROM Course c
        WHERE c.status = com.lms.course.CourseStatus.PUBLISHED
          AND c.trainingMode = :mode
          AND (LOWER(c.title) LIKE :searchPattern ESCAPE '!'
               OR LOWER(COALESCE(c.description, '')) LIKE :searchPattern ESCAPE '!')
        """)
Page<Course> searchPublishedByMode(@Param("mode") TrainingMode mode,
                                   @Param("searchPattern") String searchPattern, Pageable pageable);

}
