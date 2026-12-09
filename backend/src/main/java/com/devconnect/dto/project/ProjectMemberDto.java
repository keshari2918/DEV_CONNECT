package com.devconnect.dto.project;

import com.devconnect.domain.entity.ProjectMember;
import com.devconnect.domain.enums.PlatformRole;
import com.devconnect.domain.enums.ProjectRole;

import java.time.Instant;

public record ProjectMemberDto(
        Long id,
        Long userId,
        String name,
        String email,
        PlatformRole platformRole,
        ProjectRole projectRole,
        Instant joinedAt
) {
    public static ProjectMemberDto from(ProjectMember member) {
        return new ProjectMemberDto(
                member.getId(),
                member.getUser().getId(),
                member.getUser().getName(),
                member.getUser().getEmail(),
                member.getUser().getPlatformRole(),
                member.getProjectRole(),
                member.getJoinedAt()
        );
    }
}
