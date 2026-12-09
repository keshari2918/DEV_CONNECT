package com.devconnect.dto.project;

import com.devconnect.domain.enums.ProjectRole;
import com.devconnect.domain.enums.ProjectStatus;
import com.devconnect.dto.dashboard.ProjectMetricsDto;
import com.devconnect.dto.submission.SubmissionSummaryDto;

import java.time.Instant;
import java.util.List;

public record ProjectDetailDto(
        Long id,
        String name,
        String description,
        Long ownerId,
        String ownerName,
        ProjectStatus status,
        boolean allowSelfApproval,
        ProjectRole myProjectRole,
        Instant createdAt,
        Instant updatedAt,
        List<ProjectMemberDto> members,
        ProjectMetricsDto metrics,
        List<SubmissionSummaryDto> recentSubmissions,
        List<ActivityLogDto> recentActivity
) {
}
