package com.lms.learner;

import org.springframework.data.repository.Repository;

public interface EnrollmentRepository extends Repository<Enrollment, Long> {

    boolean existsByLearnerIdAndCourseId(Long learnerId, Long courseId);

    Enrollment save(Enrollment enrollment);
}
