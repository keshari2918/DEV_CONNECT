package com.devconnect.dto.submission;

import com.devconnect.domain.entity.CodeSubmission;
import com.devconnect.domain.enums.SubmissionStatus;
import com.devconnect.domain.enums.SubmissionType;
import com.devconnect.dto.review.ReviewDto;

import java.time.Instant;
import java.util.List;

public record SubmissionDto(
        Long id,
        Long taskId,
        String taskTitle,
        Long projectId,
        String projectName,
        Long submittedById,
        String submittedByName,
        Long reviewerId,
        String reviewerName,
        int versionNumber,
        SubmissionType submissionType,
        String repositoryUrl,
        String pullRequestUrl,
        String codeContent,
        String description,
        SubmissionStatus status,
        Instant createdAt,
        List<ReviewDto> reviews
) {
    public static SubmissionDto from(CodeSubmission submission, List<ReviewDto> reviews) {
        return new SubmissionDto(
                submission.getId(),
                submission.getTask().getId(),
                submission.getTask().getTitle(),
                submission.getTask().getProject().getId(),
                submission.getTask().getProject().getName(),
                submission.getSubmittedBy().getId(),
                submission.getSubmittedBy().getName(),
                submission.getReviewer() != null ? submission.getReviewer().getId() : null,
                submission.getReviewer() != null ? submission.getReviewer().getName() : null,
                submission.getVersionNumber(),
                submission.getSubmissionType(),
                submission.getRepositoryUrl(),
                submission.getPullRequestUrl(),
                submission.getCodeContent(),
                submission.getDescription(),
                submission.getStatus(),
                submission.getCreatedAt(),
                reviews
        );
    }
}
