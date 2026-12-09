package com.devconnect.dto.notification;

import com.devconnect.dto.PageResponse;

public record NotificationListResponse(
        PageResponse<NotificationDto> notifications,
        long unreadCount
) {
}
