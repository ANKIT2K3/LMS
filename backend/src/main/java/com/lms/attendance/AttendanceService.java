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
 * Records learner check-ins and exposes the same attendance to the assigned trainer.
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

    public record TrainerCheckIn(Long learnerId, String learnerName, String employeeCode,
                                 Instant markedAt, String attendanceStatus, int creditedMinutes) {}

    public record SessionAttendance(Long sessionId, String status, int durationMinutes,
                                    long presentCount, BigDecimal totalHours, List<TrainerCheckIn> records) {}

    public record QrView(String token, String qrImageDataUrl, Instant expiresAt,
                         Instant serverTime, int validForSeconds) {}

    @Transactional
    public ScanResult scan(Long learnerId, String learnerName, ScanRequest request) {
        if (request == null || request.token() == null || request.token().isBlank()) {
            throw new IllegalArgumentException("Scan a QR code or paste an attendance token first.");
        }
        String token = request.token().trim();
        QrTokenService.VerifiedToken verified = tokens.verify(token);

        // Check-ins and session completion take the same row lock.
        sessions.findForUpdate(verified.sessionId()).orElseThrow(AttendanceService::sessionMissing);
        tokens.verify(token);
        SessionDetailRow session = findSession(verified.sessionId());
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

    @Transactional(readOnly = true)
    public SessionAttendance sessionAttendance(Long sessionId, Long trainerId) {
        SessionDetailRow session = requireAssignedTrainer(sessionId, trainerId);
        List<TrainerCheckIn> records = attendance.findSessionAttendance(sessionId).stream()
                .map(row -> new TrainerCheckIn(row.getLearner_id(), row.getLearner_name(), row.getEmployee_code(),
                        row.getMarked_at(), row.getAttendance_status(), row.getCredited_minutes()))
                .toList();
        long present = records.stream().filter(row -> !"ABSENT".equals(row.attendanceStatus())).count();
        long totalMinutes = records.stream().mapToLong(TrainerCheckIn::creditedMinutes).sum();
        return new SessionAttendance(sessionId, session.getSession_status(), creditedMinutes(session),
                present, hours(totalMinutes), records);
    }

    @Transactional(readOnly = true)
    public QrView issueQr(Long sessionId, Long trainerId) {
        SessionDetailRow session = requireAssignedTrainer(sessionId, trainerId);
        if (!"ONGOING".equals(session.getSession_status())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Attendance QR codes can only be generated while the session is ongoing.");
        }
        QrTokenService.IssuedToken issued = tokens.issue(sessionId);
        return new QrView(issued.token(), tokens.imageDataUrl(issued.token()),
                issued.expiresAt(), issued.serverTime(), QrTokenService.VALID_SECONDS);
    }

    // ── Helpers ───────────────────────────────────────────────────────────────

    private SessionDetailRow requireAssignedTrainer(Long sessionId, Long trainerId) {
        SessionDetailRow session = findSession(sessionId);
        if (!trainerId.equals(session.getTrainer_id())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                    "Only the trainer assigned to this session can access its attendance.");
        }
        return session;
    }

    private SessionDetailRow findSession(Long sessionId) {
        return sessions.findSessionDetailById(sessionId).orElseThrow(AttendanceService::sessionMissing);
    }

    private static ResponseStatusException sessionMissing() {
        return new ResponseStatusException(HttpStatus.NOT_FOUND, "This training session could not be found.");
    }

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
        if (enrollments.existsByLearner_IdAndSession_Id(learnerId, session.getSession_id())) return true;
        Long cohortId = session.getCohort_id();
        return cohortId != null && enrollments.existsByLearner_IdAndCourse_Id(learnerId, cohortId);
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
