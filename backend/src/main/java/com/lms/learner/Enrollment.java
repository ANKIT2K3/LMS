package com.lms.learner;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import lombok.Getter;

@Entity
@Getter
@Table(name = "enrollments")
public class Enrollment {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "enrollment_id")
    private Long id;

    @Column(name = "learner_id", nullable = false)
    private Long learnerId;

    /** Set for cohort enrollment; null for direct session enrollment. */
    @Column(name = "course_id")
    private Long courseId;

    /** Set for direct session enrollment; null for cohort enrollment. */
    @Column(name = "session_id")
    private Long sessionId;

    @Column(name = "enrolled_at", nullable = false, updatable = false)
    private Instant enrolledAt;

    protected Enrollment() {}

    /** Cohort enrollment. */
    public static Enrollment forCohort(Long learnerId, Long courseId) {
        Enrollment e = new Enrollment();
        e.learnerId  = learnerId;
        e.courseId   = courseId;
        e.enrolledAt = Instant.now();
        return e;
    }

    /** Direct single-session enrollment. */
    public static Enrollment forSession(Long learnerId, Long sessionId) {
        Enrollment e = new Enrollment();
        e.learnerId  = learnerId;
        e.sessionId  = sessionId;
        e.enrolledAt = Instant.now();
        return e;
    }
}
