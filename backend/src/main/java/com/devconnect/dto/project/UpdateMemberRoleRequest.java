package com.devconnect.dto.project;

import com.devconnect.domain.enums.ProjectRole;
import jakarta.validation.constraints.NotNull;

public record UpdateMemberRoleRequest(
        @NotNull(message = "Project role is required")
        ProjectRole projectRole
) {
}
