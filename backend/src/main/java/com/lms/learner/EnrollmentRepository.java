package com.lms.learner;

import java.util.List;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.Repository;

public interface EnrollmentRepository extends Repository<Enrollment, Long> {

    boolean existsByLearnerIdAndCourseId(Long learnerId, Long courseId);

    Enrollment save(Enrollment enrollment);

    @Query(value = """
            SELECT e.enrollment_id, e.enrolled_at,
                   c.course_id, c.title, c.description, c.training_mode,
                   c.start_date, c.end_date, c.duration_hours,
                   c.status, c.progress_status
            FROM enrollments e
            JOIN courses c ON c.course_id = e.course_id
            WHERE e.learner_id = :learnerId
            ORDER BY e.enrolled_at DESC
            """, nativeQuery = true)
    List<EnrolledCourseRow> findEnrolledCoursesByLearnerId(Long learnerId);
}
