package com.lms.common;

/**
 * Standard API envelope.
 * Every response has a human-readable {@code message} (shown as a toast on the
 * frontend) and a {@code data} payload.
 */
public record ApiResponse<T>(String message, T data) {

    public static <T> ApiResponse<T> of(String message, T data) {
        return new ApiResponse<>(message, data);
    }
}
