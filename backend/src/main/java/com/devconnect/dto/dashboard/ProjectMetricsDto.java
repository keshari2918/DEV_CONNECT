package com.devconnect.dto.dashboard;

import java.util.List;

public record ProjectMetricsDto(
        long totalTasks,
        long todoCount,
        long inProgressCount,
        long inReviewCount,
        long completedCount,
        long blockedCount,
        long overdueCount,
        List<MemberContributionDto> memberContributions
) {
}
