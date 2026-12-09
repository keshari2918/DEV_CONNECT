package com.devconnect.dto.project;

import com.devconnect.domain.enums.ProjectRole;
import com.devconnect.domain.enums.ProjectStatus;

import java.time.Instant;

public record ProjectSummaryDto(
        Long id,
        String name,
        String description,
        Long ownerId,
        String ownerName,
        ProjectStatus status,
        boolean allowSelfApproval,
        int memberCount,
        long taskCount,
        ProjectRole myProjectRole,
        Instant createdAt,
        Instant updatedAt
) {
}
