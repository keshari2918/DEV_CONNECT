package com.devconnect.dto.dashboard;

import com.devconnect.dto.project.ProjectSummaryDto;
import com.devconnect.dto.submission.SubmissionSummaryDto;
import com.devconnect.dto.task.TaskDto;

import java.util.List;

public record UserDashboardDto(
        long accessibleProjectCount,
        long assignedTaskCount,
        long pendingReviewCount,
        long unreadNotificationCount,
        List<ProjectSummaryDto> projects,
        List<TaskDto> assignedTasks,
        List<SubmissionSummaryDto> pendingReviews
) {
}
