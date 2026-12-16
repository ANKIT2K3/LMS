package com.lms.session;

import java.math.BigDecimal;
import java.time.Instant;

import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import com.lms.course.Course;
import com.lms.course.TrainingMode;
import com.lms.enrollment.ProgressStatus;
import com.lms.location.Location;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

import lombok.AccessLevel;
import lombok.Getter;
import lombok.Setter;

/**
 * A session belonging to a course (cohort),
 * or a standalone event when course is null.
 */
@Entity
@Getter
@Setter
@Table(name = "sessions")
public class TrainingSession {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "session_id")
    @Setter(AccessLevel.NONE)
    private Long id;

    /** NULL = standalone event. */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "course_id")
    private Course course;

    @Column(name = "trainer_id", nullable = false)
    private Long trainerId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "location_id")
    private Location location;

    @Column(nullable = false, length = 200)
    private String title;

    @Column
    private String description;

    @Enumerated(EnumType.STRING)
    @Column(name = "training_mode", nullable = false, length = 20)
    private TrainingMode trainingMode;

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

    @Column(name = "duration_hours", precision = 6, scale = 2)
    private BigDecimal durationHours;

    @Enumerated(EnumType.STRING)
    @Column(name = "progress_status", nullable = false, length = 20)
    private ProgressStatus progressStatus;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 20)
    private SessionStatus status;

    @Column(name = "cancel_reason")
    private String cancelReason;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected TrainingSession() {
    }

    public static TrainingSession create() {
        return new TrainingSession();
    }

    // ----- Compatibility methods -----

    public Long getCourseId() {
        return course == null ? null : course.getId();
    }

    public Long getLocationId() {
        return location == null ? null : location.getId();
    }

    public String getMeetingLink() {
        return meetingUrl;
    }

    public void setMeetingLink(String meetingLink) {
        this.meetingUrl = meetingLink;
    }

    public boolean isEvent() {
        return course == null;
    }
}