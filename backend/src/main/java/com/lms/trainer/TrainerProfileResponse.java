package com.lms.trainer;

public record TrainerProfileResponse(Long userId, String fullName, String email, String role) {
}
