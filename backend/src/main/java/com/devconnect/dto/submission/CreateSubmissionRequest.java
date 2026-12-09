package com.devconnect.dto.submission;

import com.devconnect.domain.enums.SubmissionType;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record CreateSubmissionRequest(
        @NotNull(message = "Submission type is required")
        SubmissionType submissionType,

        @Size(max = 500, message = "Repository URL must not exceed 500 characters")
        String repositoryUrl,

        @Size(max = 500, message = "Pull request URL must not exceed 500 characters")
        String pullRequestUrl,

        @Size(max = 50000, message = "Code snippet must not exceed 50,000 characters")
        String codeContent,

        @Size(max = 2000, message = "Description must not exceed 2000 characters")
        String description,

        Long reviewerId
) {
}
