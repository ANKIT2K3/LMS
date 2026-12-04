package com.lms.trainer;

import com.lms.enrollment.EnrollmentResponse;
import java.util.List;

public record AssignmentResult(List<EnrollmentResponse> assigned, List<Skipped> skipped) {
    public record Skipped(Long learnerId, String reason) {
    }
}
