package com.devconnect.dto.review;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record CreateReviewCommentRequest(
        @NotBlank(message = "Comment text is required")
        @Size(max = 4000, message = "Comment must not exceed 4000 characters")
        String commentText
) {
}
