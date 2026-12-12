package com.devconnect.dto.auth;

import com.devconnect.domain.entity.User;
import com.devconnect.domain.enums.AuthProvider;
import com.devconnect.domain.enums.PlatformRole;

import java.time.Instant;

public record UserDto(
        Long id,
        String name,
        String email,
        PlatformRole platformRole,
        AuthProvider authProvider,
        boolean active,
        Instant createdAt
) {
    public static UserDto from(User user) {
        return new UserDto(
                user.getId(),
                user.getName(),
                user.getEmail(),
                user.getPlatformRole(),
                user.getAuthProvider(),
                user.isActive(),
                user.getCreatedAt()
        );
    }
}
