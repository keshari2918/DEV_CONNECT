package com.devconnect.dto.dashboard;

public record MemberContributionDto(
        Long userId,
        String userName,
        long tasksCompleted,
        long reviewsCompleted
) {
}
