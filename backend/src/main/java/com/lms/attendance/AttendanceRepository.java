package com.lms.attendance;

import java.time.Instant;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface AttendanceRepository extends JpaRepository<AttendanceRecord, Long> {

    boolean existsBySessionIdAndLearnerId(Long sessionId, Long learnerId);

    long countBySessionId(Long sessionId);

    boolean existsByLearnerId(Long learnerId);

    @Query(value = """
            SELECT a.session_id,
                   s.title   AS session_title,
                   u.full_name AS trainer_name,
                   s.start_at AS training_date,
                   a.marked_at,
                   a.attendance_status,
                   a.credited_minutes
            FROM attendance a
            JOIN sessions s ON s.session_id = a.session_id
            JOIN users   u ON u.user_id   = s.trainer_id
            WHERE a.learner_id = :learnerId
            ORDER BY a.marked_at DESC
            """, nativeQuery = true)
    List<AttendanceHistoryRow> findHistoryByLearnerId(@Param("learnerId") Long learnerId);

    @Query(value = """
            SELECT a.learner_id, u.full_name AS learner_name, u.employee_code,
                   a.marked_at, a.attendance_status, a.credited_minutes
            FROM attendance a
            JOIN users u ON u.user_id = a.learner_id
            WHERE a.session_id = :sessionId
            ORDER BY a.marked_at DESC, a.attendance_id DESC
            """, nativeQuery = true)
    List<SessionAttendanceRow> findSessionAttendance(@Param("sessionId") Long sessionId);

    interface SessionAttendanceRow {
        Long getLearner_id();
        String getLearner_name();
        String getEmployee_code();
        Instant getMarked_at();
        String getAttendance_status();
        int getCredited_minutes();
    }
}
