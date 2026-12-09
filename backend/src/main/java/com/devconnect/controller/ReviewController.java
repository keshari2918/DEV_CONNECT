package com.devconnect.controller;

import com.devconnect.dto.review.CreateReviewCommentRequest;
import com.devconnect.dto.review.CreateReviewRequest;
import com.devconnect.dto.review.ReviewCommentDto;
import com.devconnect.dto.review.ReviewDto;
import com.devconnect.security.SecurityUtils;
import com.devconnect.service.ReviewService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@Tag(name = "Code Reviews", description = "Review decisions and feedback comments")
public class ReviewController {

    private final ReviewService reviewService;

    public ReviewController(ReviewService reviewService) {
        this.reviewService = reviewService;
    }

    @PostMapping("/api/submissions/{submissionId}/reviews")
    @Operation(summary = "Submit a review decision (APPROVED or CHANGES_REQUESTED)")
    public ResponseEntity<ReviewDto> createReview(
            @PathVariable Long submissionId,
            @Valid @RequestBody CreateReviewRequest request) {
        ReviewDto created = reviewService.createReview(submissionId, request, SecurityUtils.getCurrentUser());
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @PostMapping("/api/reviews/{reviewId}/comments")
    @Operation(summary = "Add a comment to a review")
    public ResponseEntity<ReviewCommentDto> addComment(
            @PathVariable Long reviewId,
            @Valid @RequestBody CreateReviewCommentRequest request) {
        ReviewCommentDto created = reviewService.addComment(reviewId, request, SecurityUtils.getCurrentUser());
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }
}
