package com.devconnect.dto.auth;

import com.devconnect.domain.enums.PlatformRole;
import jakarta.validation.constraints.NotNull;

public record AdminUpdateUserRequest(
        @NotNull(message = "Platform role is required")
        PlatformRole platformRole,

        @NotNull(message = "Active status is required")
        Boolean active
) {
}
