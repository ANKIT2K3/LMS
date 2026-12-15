package com.lms.trainer;

import com.lms.session.MaterialType;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/** materialType defaults to DOCUMENT and sortOrder to "after the last one" when left out. */
public record MaterialRequest(
        @NotBlank @Size(max = 200) String title,
        @NotBlank @Size(max = 500) @Pattern(regexp = "^https?://\\S+$", message = "must be an http(s) URL") String materialUrl,
        MaterialType materialType,
        @Min(0) Integer sortOrder) {
}
