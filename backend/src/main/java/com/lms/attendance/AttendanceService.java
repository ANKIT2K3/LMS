package com.lms.attendance;

import com.lms.learner.EnrollmentRepository;
import com.lms.session.SessionDetailRow;
import com.lms.session.TrainingSessionRepository;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

/**
 * Learner-side attendance recording, ported from the Scanner_Attendance
 * prototype. A learner scans a QR code shown by the trainer; the token
 * identifies the LMS session, and the learner is taken from the JWT
 * (no self-reported identity).
 */
@Service
public class AttendanceService {

    private final AttendanceRepository attendance;
    private final EnrollmentRepository enrollments;
    private final TrainingSessionRepository sessions;
    private final QrTokenService tokens;

    public AttendanceService(AttendanceRepository attendance,
                              EnrollmentRepository enrollments,
                              TrainingSessionRepository sessions,
                              QrTokenService tokens) {
        this.attendance = attendance;
        this.enrollments = enrollments;
        this.sessions = sessions;
        this.tokens = tokens;
    }

    public record ScanRequest(String token) {}

    public record ScanResult(Long sessionId, String sessionTitle, String trainerName,
                             String learnerName, Instant markedAt, String attendanceStatus,
                             int creditedMinutes, BigDecimal creditedHours) {}

    public record HistoryRow(Long sessionId, String sessionTitle, String trainerName,
                            Instant trainingDate, Instant markedAt, String attendanceStatus,
                            int creditedMinutes) {}

    public record LearnerHistory(String learnerName, long totalSessions,
                                 long totalMinutes, BigDecimal totalHours,
                                 List<HistoryRow> records) {}

    @Transactional
    public ScanResult scan(Long learnerId, String learnerName, ScanRequest request) {
        if (request == null || request.token() == null || request.token().isBlank()) {
            throw new IllegalArgumentException("Scan a QR code or paste an attendance token first.");
        }
        QrTokenService.VerifiedToken verified = tokens.verify(request.token().trim());

        SessionDetailRow session = sessions.findSessionDetailById(verified.sessionId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                        "This training session could not be found."));

        requireOpen(session);

        if (!isEnrolled(learnerId, session)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                    "You are not enrolled in this session, so attendance cannot be recorded.");
        }

        if (attendance.existsBySessionIdAndLearnerId(session.getSession_id(), learnerId)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Attendance is already recorded for this session. No additional learning hours were awarded.");
        }

        int creditedMinutes = creditedMinutes(session);

        AttendanceRecord entry = new AttendanceRecord();
        entry.setSessionId(session.getSession_id());
        entry.setLearnerId(learnerId);
        entry.setAttendanceStatus("PRESENT");
        entry.setMarkedAt(Instant.now());
        entry.setCreditedMinutes(creditedMinutes);
        attendance.saveAndFlush(entry); // DB unique constraint is the final safeguard.

        return new ScanResult(session.getSession_id(), session.getSession_title(),
                session.getTrainer_name(), learnerName, entry.getMarkedAt(),
                entry.getAttendanceStatus(), creditedMinutes, hours(creditedMinutes));
    }

    @Transactional(readOnly = true)
    public LearnerHistory history(Long learnerId, String learnerName) {
        List<AttendanceHistoryRow> rows = attendance.findHistoryByLearnerId(learnerId);
        long totalMinutes = rows.stream().mapToLong(AttendanceHistoryRow::getCredited_minutes).sum();
        List<HistoryRow> records = rows.stream()
                .map(r -> new HistoryRow(r.getSession_id(), r.getSession_title(), r.getTrainer_name(),
                        r.getTraining_date(), r.getMarked_at(), r.getAttendance_status(),
                        r.getCredited_minutes()))
                .toList();
        return new LearnerHistory(learnerName, records.size(), totalMinutes, hours(totalMinutes), records);
    }

    /**
     * Issues a fresh QR token for a session. Called by the trainer endpoint;
     * the trainer dashboard polls this every few seconds while the session is
     * ONGOING so learners always have a live code to scan.
     */
    public QrTokenService.IssuedToken issueQr(SessionDetailRow session) {
        return tokens.issue(session.getSession_id());
    }

    // ── Helpers ───────────────────────────────────────────────────────────────

    private void requireOpen(SessionDetailRow session) {
        String status = session.getSession_status();
        if ("COMPLETED".equals(status)) {
            throw new ResponseStatusException(HttpStatus.GONE,
                    "This training session has ended. Attendance is now closed.");
        }
        if ("CANCELLED".equals(status)) {
            throw new ResponseStatusException(HttpStatus.GONE,
                    "This training session was cancelled.");
        }
        if (!"ONGOING".equals(status)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "This training session has not started yet. Scan again once the trainer marks it ongoing.");
        }
    }

    private boolean isEnrolled(Long learnerId, SessionDetailRow session) {
        if (enrollments.existsByLearnerIdAndSessionId(learnerId, session.getSession_id())) return true;
        Long cohortId = session.getCohort_id();
        return cohortId != null && enrollments.existsByLearnerIdAndCourseId(learnerId, cohortId);
    }

    private int creditedMinutes(SessionDetailRow session) {
        BigDecimal hours = session.getSession_duration_hours();
        if (hours != null && hours.compareTo(BigDecimal.ZERO) > 0) {
            return hours.multiply(BigDecimal.valueOf(60)).setScale(0, RoundingMode.HALF_UP).intValueExact();
        }
        long minutes = Duration.between(session.getStart_at(), session.getEnd_at()).toMinutes();
        return (int) Math.max(minutes, 0);
    }

    private BigDecimal hours(long minutes) {
        return BigDecimal.valueOf(minutes).divide(BigDecimal.valueOf(60), 2, RoundingMode.HALF_UP);
    }
}
