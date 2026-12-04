package com.lms.trainer;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/** A recorded lesson. sequenceNo is optional: new lessons go to the end by default. */
public record ContentRequest(
        @NotBlank @Size(max = 200) String title,
        @NotBlank @Size(max = 1000) @Pattern(regexp = "^https?://\\S+$", message = "must be an http(s) URL") String contentUrl,
        @Min(1) Integer durationMinutes,
        @Min(1) Integer sequenceNo) {
}
