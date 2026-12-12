package com.lms.attendance;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import java.time.Instant;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * One attendance record per (session, learner). The database-level unique
 * constraint is the final safeguard against duplicate check-ins racing each
 * other through the service-level check.
 */
@Entity
@Getter
@Setter
@NoArgsConstructor
@Table(name = "attendance",
        uniqueConstraints = @UniqueConstraint(name = "uq_attendance_session_learner",
                columnNames = {"session_id", "learner_id"}))
public class AttendanceRecord {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "attendance_id")
    private Long id;

    @Column(name = "session_id", nullable = false)
    private Long sessionId;

    /** Same learner id convention as enrollments (authenticated user id). */
    @Column(name = "learner_id", nullable = false)
    private Long learnerId;

    @Column(name = "attendance_status", nullable = false, length = 16)
    private String attendanceStatus;

    @Column(name = "marked_at", nullable = false)
    private Instant markedAt;

    @Column(name = "credited_minutes", nullable = false)
    private int creditedMinutes;
}
