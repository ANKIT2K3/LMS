package com.lms.attendance;

import com.lms.attendance.AttendanceService.HistoryRow;
import com.lms.attendance.AttendanceService.LearnerHistory;
import com.lms.attendance.AttendanceService.ScanRequest;
import com.lms.attendance.AttendanceService.ScanResult;
import com.lms.auth.LmsUserDetails;
import com.lms.common.ApiResponse;
import com.lms.session.SessionDetailRow;
import com.lms.session.TrainingSessionRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

/**
 * Attendance endpoints.
 *
 * Learner side (fully integrated):
 *   POST /api/learner/attendance/scan   — record attendance from a QR token
 *   GET  /api/learner/attendance/history — the learner's attendance + credited hours
 *
 * Trainer side (minimal hook so learners have a QR to scan; the full trainer
 * panel from the Scanner_Attendance prototype can be integrated later):
 *   GET  /api/trainer/sessions/{sessionId}/attendance-qr — fresh QR for a session
 */
@RestController
@RequestMapping("/api")
public class AttendanceController {

    private final AttendanceService service;
    private final TrainingSessionRepository sessions;
    private final QrTokenService tokens;

    public AttendanceController(AttendanceService service,
                                TrainingSessionRepository sessions,
                                QrTokenService tokens) {
        this.service = service;
        this.sessions = sessions;
        this.tokens = tokens;
    }

    public record ScanRequestDto(@NotBlank @Size(max = 1024) String token) {}

    public record QrView(String token, String qrImageDataUrl, Instant expiresAt,
                         Instant serverTime, int validForSeconds) {}

    // ── LEARNER ──────────────────────────────────────────────────────────────

    @PostMapping("/learner/attendance/scan")
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<ScanResult> scan(@Valid @RequestBody ScanRequestDto input,
                                         @AuthenticationPrincipal LmsUserDetails principal) {
        requireLearner(principal);
        ScanResult result = service.scan(
                principal.getAccount().getId(),
                principal.getAccount().getFullName(),
                new ScanRequest(input.token()));
        return ApiResponse.of("Attendance recorded. Learning hours credited to your profile.", result);
    }

    @GetMapping("/learner/attendance/history")
    public ApiResponse<LearnerHistory> history(@AuthenticationPrincipal LmsUserDetails principal) {
        requireLearner(principal);
        LearnerHistory history = service.history(
                principal.getAccount().getId(),
                principal.getAccount().getFullName());
        return ApiResponse.of("Attendance history loaded", history);
    }

    // ── TRAINER (minimal QR issuance hook) ────────────────────────────────────

    @GetMapping("/trainer/sessions/{sessionId}/attendance-qr")
    public ApiResponse<QrView> attendanceQr(@PathVariable Long sessionId,
                                            @AuthenticationPrincipal LmsUserDetails principal) {
        requireTrainer(principal);
        SessionDetailRow session = sessions.findSessionDetailById(sessionId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                        "This training session could not be found."));

        if (!"ONGOING".equals(session.getSession_status())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Attendance QR codes can only be generated while the session is ONGOING.");
        }
        if (!principal.getAccount().getId().equals(session.getTrainer_id())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                    "Only the trainer assigned to this session can generate its attendance QR code.");
        }

        QrTokenService.IssuedToken issued = service.issueQr(session);
        QrView view = new QrView(issued.token(), tokens.imageDataUrl(issued.token()),
                issued.expiresAt(), issued.serverTime(), QrTokenService.VALID_SECONDS);
        return ApiResponse.of("QR code issued — valid for " + QrTokenService.VALID_SECONDS + " seconds", view);
    }

    // ── Guards ───────────────────────────────────────────────────────────────

    private void requireLearner(LmsUserDetails principal) {
        if (principal == null) throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);
    }

    private void requireTrainer(LmsUserDetails principal) {
        if (principal == null) throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);
    }
}
