package com.lms.attendance;

import java.time.Instant;

/**
 * Native query projection — one row per attendance record, joined with the
 * session and its trainer. Column aliases follow the SessionDetailRow
 * convention (underscore aliases for native queries).
 */
public interface AttendanceHistoryRow {

    Long    getSession_id();
    String  getSession_title();
    String  getTrainer_name();
    Instant getTraining_date();   // session.start_at
    Instant getMarked_at();
    String  getAttendance_status();
    int     getCredited_minutes();
}
