package com.devconnect.dto.notification;

import com.devconnect.domain.entity.Notification;
import com.devconnect.domain.enums.NotificationEventType;
import com.devconnect.domain.enums.RelatedEntityType;

import java.time.Instant;

public record NotificationDto(
        Long id,
        NotificationEventType eventType,
        String message,
        RelatedEntityType relatedEntityType,
        Long relatedEntityId,
        boolean read,
        Instant createdAt
) {
    public static NotificationDto from(Notification n) {
        return new NotificationDto(
                n.getId(),
                n.getEventType(),
                n.getMessage(),
                n.getRelatedEntityType(),
                n.getRelatedEntityId(),
                n.isRead(),
                n.getCreatedAt()
        );
    }
}
