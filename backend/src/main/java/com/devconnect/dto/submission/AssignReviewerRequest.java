package com.devconnect.dto.submission;

import jakarta.validation.constraints.NotNull;

public record AssignReviewerRequest(
        @NotNull(message = "Reviewer userId is required")
        Long reviewerId
) {
}
