package com.lms.trainer;

import com.lms.course.CourseStatus;
import jakarta.validation.constraints.NotNull;

public record StatusRequest(@NotNull CourseStatus status) {
}
