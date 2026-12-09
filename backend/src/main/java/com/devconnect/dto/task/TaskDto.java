package com.devconnect.dto.task;

import com.devconnect.domain.entity.Task;
import com.devconnect.domain.enums.SubmissionStatus;
import com.devconnect.domain.enums.TaskPriority;
import com.devconnect.domain.enums.TaskStatus;

import java.time.Instant;
import java.time.LocalDate;

public record TaskDto(
        Long id,
        Long projectId,
        String projectName,
        String title,
        String description,
        Long assigneeId,
        String assigneeName,
        Long reviewerId,
        String reviewerName,
        Long createdById,
        String createdByName,
        TaskPriority priority,
        TaskStatus status,
        LocalDate dueDate,
        int submissionCount,
        SubmissionStatus latestSubmissionStatus,
        Instant createdAt,
        Instant updatedAt
) {
    public static TaskDto from(Task task, int submissionCount, SubmissionStatus latestSubmissionStatus) {
        return new TaskDto(
                task.getId(),
                task.getProject().getId(),
                task.getProject().getName(),
                task.getTitle(),
                task.getDescription(),
                task.getAssignee() != null ? task.getAssignee().getId() : null,
                task.getAssignee() != null ? task.getAssignee().getName() : null,
                task.getReviewer() != null ? task.getReviewer().getId() : null,
                task.getReviewer() != null ? task.getReviewer().getName() : null,
                task.getCreatedBy().getId(),
                task.getCreatedBy().getName(),
                task.getPriority(),
                task.getStatus(),
                task.getDueDate(),
                submissionCount,
                latestSubmissionStatus,
                task.getCreatedAt(),
                task.getUpdatedAt()
        );
    }
}
