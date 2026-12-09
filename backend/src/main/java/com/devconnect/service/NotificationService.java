package com.devconnect.service;

import com.devconnect.domain.entity.Notification;
import com.devconnect.domain.entity.User;
import com.devconnect.domain.enums.NotificationEventType;
import com.devconnect.domain.enums.RelatedEntityType;
import com.devconnect.dto.PageResponse;
import com.devconnect.dto.notification.NotificationDto;
import com.devconnect.dto.notification.NotificationListResponse;
import com.devconnect.exception.ForbiddenException;
import com.devconnect.exception.ResourceNotFoundException;
import com.devconnect.repository.NotificationRepository;
import com.devconnect.repository.UserRepository;
import com.devconnect.security.UserPrincipal;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Collection;

@Service
public class NotificationService {

    private final NotificationRepository notificationRepository;
    private final UserRepository userRepository;

    public NotificationService(NotificationRepository notificationRepository, UserRepository userRepository) {
        this.notificationRepository = notificationRepository;
        this.userRepository = userRepository;
    }

    @Transactional
    public void notify(
            User recipient,
            NotificationEventType eventType,
            String message,
            RelatedEntityType entityType,
            Long entityId) {
        if (recipient == null) {
            return;
        }
        Notification notification = new Notification();
        notification.setRecipient(recipient);
        notification.setEventType(eventType);
        notification.setMessage(message);
        notification.setRelatedEntityType(entityType);
        notification.setRelatedEntityId(entityId);
        notification.setRead(false);
        notificationRepository.save(notification);
    }

    @Transactional
    public void notifyUserIds(
            Collection<Long> recipientIds,
            Long excludeActorId,
            NotificationEventType eventType,
            String message,
            RelatedEntityType entityType,
            Long entityId) {
        for (Long recipientId : recipientIds) {
            if (recipientId != null && !recipientId.equals(excludeActorId)) {
                userRepository.findById(recipientId)
                        .ifPresent(user -> notify(user, eventType, message, entityType, entityId));
            }
        }
    }

    @Transactional(readOnly = true)
    public NotificationListResponse getMyNotifications(
            UserPrincipal currentUser,
            boolean unreadOnly,
            Pageable pageable) {
        Page<Notification> page = unreadOnly
                ? notificationRepository.findByRecipientIdAndReadFalseOrderByCreatedAtDesc(currentUser.getId(), pageable)
                : notificationRepository.findByRecipientIdOrderByCreatedAtDesc(currentUser.getId(), pageable);
        long unreadCount = notificationRepository.countByRecipientIdAndReadFalse(currentUser.getId());
        return new NotificationListResponse(PageResponse.from(page, NotificationDto::from), unreadCount);
    }

    @Transactional
    public NotificationDto markAsRead(Long notificationId, UserPrincipal currentUser) {
        Notification notification = notificationRepository.findById(notificationId)
                .orElseThrow(() -> new ResourceNotFoundException("Notification not found"));
        if (!notification.getRecipient().getId().equals(currentUser.getId())) {
            throw new ForbiddenException("You cannot modify another user's notification");
        }
        notification.setRead(true);
        return NotificationDto.from(notificationRepository.save(notification));
    }

    @Transactional
    public int markAllAsRead(UserPrincipal currentUser) {
        return notificationRepository.markAllAsRead(currentUser.getId());
    }
}
