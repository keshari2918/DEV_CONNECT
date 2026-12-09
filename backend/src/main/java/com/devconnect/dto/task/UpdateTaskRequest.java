package com.devconnect.dto.task;

import com.devconnect.domain.enums.TaskPriority;
import com.devconnect.domain.enums.TaskStatus;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;

public record UpdateTaskRequest(
        @NotBlank(message = "Task title is required")
        @Size(min = 2, max = 200, message = "Title must be between 2 and 200 characters")
        String title,

        @Size(max = 4000, message = "Description must not exceed 4000 characters")
        String description,

        @NotNull(message = "Priority is required")
        TaskPriority priority,

        TaskStatus status,

        Long assigneeId,

        Long reviewerId,

        LocalDate dueDate
) {
}
