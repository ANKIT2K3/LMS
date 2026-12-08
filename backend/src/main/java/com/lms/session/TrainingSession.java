package com.lms.session;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.time.Instant;
import lombok.Getter;
import org.hibernate.annotations.Immutable;

@Entity
@Immutable
@Getter
@Table(name = "sessions")
public class TrainingSession {

    @Id
    @Column(name = "session_id")
    private Long id;

    /** Nullable — null when session is standalone (not part of a cohort). */
    @Column(name = "course_id")
    private Long courseId;

    @Column(name = "trainer_id", nullable = false)
    private Long trainerId;

    @Column(name = "location_id")
    private Long locationId;

    @Column(nullable = false, length = 200)
    private String title;

    @Column
    private String description;

    @Column(name = "training_mode", nullable = false, length = 20)
    private String trainingMode;

    @Column(length = 150)
    private String venue;

    /** Nullable — only set for ONLINE sessions. */
    @Column(name = "meeting_url", length = 500)
    private String meetingUrl;

    @Column(name = "start_at", nullable = false)
    private Instant startAt;

    @Column(name = "end_at", nullable = false)
    private Instant endAt;

    @Column
    private Integer capacity;

    @Column(name = "duration_hours")
    private BigDecimal durationHours;

    @Column(name = "progress_status", nullable = false, length = 20)
    private String progressStatus;

    @Column(nullable = false, length = 20)
    private String status;

    protected TrainingSession() {}
}
