package com.lms.trainer;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record CancelSessionRequest(@NotBlank @Size(max = 500) String reason) {
}
