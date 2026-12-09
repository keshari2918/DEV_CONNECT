package com.devconnect.dto.project;

import com.devconnect.domain.enums.ProjectRole;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotNull;

public record AddProjectMemberRequest(
        Long userId,

        @Email(message = "Invalid email format")
        String email,

        @NotNull(message = "Project role is required")
        ProjectRole projectRole
) {
}
