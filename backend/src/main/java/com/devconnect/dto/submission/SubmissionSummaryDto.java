package com.devconnect.dto.submission;

import com.devconnect.domain.entity.CodeSubmission;
import com.devconnect.domain.enums.SubmissionStatus;
import com.devconnect.domain.enums.SubmissionType;

import java.time.Instant;

public record SubmissionSummaryDto(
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
        String description,
        SubmissionStatus status,
        Instant createdAt
) {
    public static SubmissionSummaryDto from(CodeSubmission submission) {
        return new SubmissionSummaryDto(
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
                submission.getDescription(),
                submission.getStatus(),
                submission.getCreatedAt()
        );
    }
}
