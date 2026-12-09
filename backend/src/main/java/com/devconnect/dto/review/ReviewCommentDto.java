package com.devconnect.dto.review;

import com.devconnect.domain.entity.ReviewComment;

import java.time.Instant;

public record ReviewCommentDto(
        Long id,
        Long reviewId,
        Long authorId,
        String authorName,
        String commentText,
        Instant createdAt
) {
    public static ReviewCommentDto from(ReviewComment comment) {
        return new ReviewCommentDto(
                comment.getId(),
                comment.getReview().getId(),
                comment.getAuthor().getId(),
                comment.getAuthor().getName(),
                comment.getCommentText(),
                comment.getCreatedAt()
        );
    }
}
