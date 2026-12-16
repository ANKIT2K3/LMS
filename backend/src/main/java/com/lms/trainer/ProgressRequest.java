package com.lms.trainer;

import com.lms.enrollment.ProgressStatus;
import jakarta.validation.constraints.NotNull;

public record ProgressRequest(@NotNull ProgressStatus status) {
}
