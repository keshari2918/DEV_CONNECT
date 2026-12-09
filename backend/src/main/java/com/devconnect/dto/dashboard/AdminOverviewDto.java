package com.devconnect.dto.dashboard;

public record AdminOverviewDto(
        long totalUsers,
        long totalProjects,
        long activeProjects,
        long archivedProjects,
        long totalTasks,
        long totalSubmissions,
        long totalReviews
) {
}
