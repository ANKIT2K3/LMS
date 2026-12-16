package com.lms.attendance;

import com.lms.attendance.AttendanceService.LearnerHistory;
import com.lms.attendance.AttendanceService.QrView;
import com.lms.attendance.AttendanceService.ScanRequest;
import com.lms.attendance.AttendanceService.ScanResult;
import com.lms.attendance.AttendanceService.SessionAttendance;
import com.lms.auth.LmsUserDetails;
import com.lms.common.ApiResponse;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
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

@RestController
@RequestMapping("/api")
public class AttendanceController {

    private final AttendanceService service;

    public AttendanceController(AttendanceService service) {
        this.service = service;
    }

    public record ScanRequestDto(@NotBlank @Size(max = 1024) String token) {}

    // ── LEARNER ──────────────────────────────────────────────────────────────

    @PostMapping("/learner/attendance/scan")
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<ScanResult> scan(@Valid @RequestBody ScanRequestDto input,
                                         @AuthenticationPrincipal LmsUserDetails principal) {
        requireAccount(principal);
        ScanResult result = service.scan(
                principal.getAccount().getId(),
                principal.getAccount().getFullName(),
                new ScanRequest(input.token()));
        return ApiResponse.of("Attendance recorded. Learning hours credited to your profile.", result);
    }

    @GetMapping("/learner/attendance/history")
    public ApiResponse<LearnerHistory> history(@AuthenticationPrincipal LmsUserDetails principal) {
        requireAccount(principal);
        LearnerHistory history = service.history(
                principal.getAccount().getId(),
                principal.getAccount().getFullName());
        return ApiResponse.of("Attendance history loaded", history);
    }

    // ── TRAINER ───────────────────────────────────────────────────────────────

    @GetMapping("/trainer/sessions/{sessionId}/attendance")
    public ApiResponse<SessionAttendance> sessionAttendance(@PathVariable Long sessionId,
                                                             @AuthenticationPrincipal LmsUserDetails principal) {
        requireAccount(principal);
        return ApiResponse.of("Session attendance loaded",
                service.sessionAttendance(sessionId, principal.getAccount().getId()));
    }

    @GetMapping("/trainer/sessions/{sessionId}/attendance-qr")
    public ApiResponse<QrView> attendanceQr(@PathVariable Long sessionId,
                                            @AuthenticationPrincipal LmsUserDetails principal) {
        requireAccount(principal);
        QrView view = service.issueQr(sessionId, principal.getAccount().getId());
        return ApiResponse.of("QR code issued — valid for " + QrTokenService.VALID_SECONDS + " seconds", view);
    }

    // ── Guards ───────────────────────────────────────────────────────────────

    private void requireAccount(LmsUserDetails principal) {
        if (principal == null) throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);
    }
}
