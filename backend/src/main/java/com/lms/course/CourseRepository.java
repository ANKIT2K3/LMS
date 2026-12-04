package com.lms.course;

import com.lms.common.CodeCount;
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
            SELECT c.*
            FROM courses c
            JOIN lookups l ON l.lookup_id = c.status_id
            JOIN lookup_types t ON t.lookup_type_id = l.lookup_type_id
            WHERE t.type_code = 'COURSE_STATUS' AND l.lookup_code = 'PUBLISHED'
            ORDER BY c.title, c.course_id
            """, nativeQuery = true)
    List<Course> findPublishedCourses();

    Course saveAndFlush(Course course);

    // ----- trainer side -----

    @EntityGraph(attributePaths = {"trainer", "location", "trainingMode", "status", "progressStatus"})
    Optional<Course> findByIdAndTrainer_Id(Long id, Long trainerId);

    @EntityGraph(attributePaths = {"trainer", "location", "trainingMode", "status", "progressStatus"})
    List<Course> findByTrainer_IdOrderByCreatedAtDescIdDesc(Long trainerId);

    @EntityGraph(attributePaths = {"trainer", "location", "trainingMode", "status", "progressStatus"})
    List<Course> findByTrainer_IdAndStatus_CodeOrderByCreatedAtDescIdDesc(Long trainerId, String statusCode);

    @Query("""
            SELECT new com.lms.common.CodeCount(c.status.code, COUNT(c))
            FROM Course c
            WHERE c.trainer.id = :trainerId
            GROUP BY c.status.code
            """)
    List<CodeCount> statusCountsForTrainer(@Param("trainerId") Long trainerId);

    // ----- catalogue (learner side) -----

    @EntityGraph(attributePaths = {"trainer", "location", "trainingMode", "status", "progressStatus"})
    Optional<Course> findByIdAndStatus_Code(Long id, String statusCode);

    /**
     * Published courses filtered by training mode and a title/description search.
     * Pass "%" as modePattern for any mode; searchPattern is a lower-cased LIKE pattern escaped with '!'.
     */
    @EntityGraph(attributePaths = {"trainer", "location", "trainingMode", "status", "progressStatus"})
    @Query("""
            SELECT c FROM Course c
            WHERE c.status.code = 'PUBLISHED'
              AND c.trainingMode.code LIKE :modePattern
              AND (LOWER(c.title) LIKE :searchPattern ESCAPE '!'
                   OR LOWER(COALESCE(c.description, '')) LIKE :searchPattern ESCAPE '!')
            """)
    Page<Course> searchPublished(@Param("modePattern") String modePattern,
                                 @Param("searchPattern") String searchPattern,
                                 Pageable pageable);
}
