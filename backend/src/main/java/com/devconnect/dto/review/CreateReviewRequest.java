package com.devconnect.dto.review;

import com.devconnect.domain.enums.ReviewDecision;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record CreateReviewRequest(
        @NotNull(message = "Review decision is required")
        ReviewDecision decision,

        @Size(max = 2000, message = "Summary must not exceed 2000 characters")
        String summary,

        @Size(max = 4000, message = "Initial comment must not exceed 4000 characters")
        String initialComment
) {
}
