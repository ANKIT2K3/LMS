package com.lms.trainer;

import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.List;

public record AssignRequest(@NotEmpty @Size(max = 200) List<@NotNull Long> learnerIds) {
}
