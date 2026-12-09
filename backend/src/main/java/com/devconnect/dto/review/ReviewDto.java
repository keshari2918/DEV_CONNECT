package com.devconnect.dto.review;

import com.devconnect.domain.entity.Review;
import com.devconnect.domain.enums.ReviewDecision;

import java.time.Instant;
import java.util.List;

public record ReviewDto(
        Long id,
        Long submissionId,
        Long reviewerId,
        String reviewerName,
        ReviewDecision decision,
        String summary,
        Instant reviewedAt,
        List<ReviewCommentDto> comments
) {
    public static ReviewDto from(Review review, List<ReviewCommentDto> comments) {
        return new ReviewDto(
                review.getId(),
                review.getSubmission().getId(),
                review.getReviewer().getId(),
                review.getReviewer().getName(),
                review.getDecision(),
                review.getSummary(),
                review.getReviewedAt(),
                comments
        );
    }
}
