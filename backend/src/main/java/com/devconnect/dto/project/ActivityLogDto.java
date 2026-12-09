package com.devconnect.dto.project;

import com.devconnect.domain.entity.ActivityLog;
import com.devconnect.domain.enums.RelatedEntityType;

import java.time.Instant;

public record ActivityLogDto(
        Long id,
        Long actorId,
        String actorName,
        String actionType,
        String description,
        RelatedEntityType relatedEntityType,
        Long relatedEntityId,
        Instant createdAt
) {
    public static ActivityLogDto from(ActivityLog log) {
        return new ActivityLogDto(
                log.getId(),
                log.getActor().getId(),
                log.getActor().getName(),
                log.getActionType(),
                log.getDescription(),
                log.getRelatedEntityType(),
                log.getRelatedEntityId(),
                log.getCreatedAt()
        );
    }
}
