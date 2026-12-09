package com.devconnect.service;

import com.devconnect.domain.entity.ActivityLog;
import com.devconnect.domain.entity.Project;
import com.devconnect.domain.entity.User;
import com.devconnect.domain.enums.RelatedEntityType;
import com.devconnect.repository.ActivityLogRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ActivityLogService {

    private final ActivityLogRepository activityLogRepository;

    public ActivityLogService(ActivityLogRepository activityLogRepository) {
        this.activityLogRepository = activityLogRepository;
    }

    @Transactional
    public void log(
            Project project,
            User actor,
            String actionType,
            String description,
            RelatedEntityType entityType,
            Long entityId) {
        ActivityLog entry = new ActivityLog();
        entry.setProject(project);
        entry.setActor(actor);
        entry.setActionType(actionType);
        entry.setDescription(description);
        entry.setRelatedEntityType(entityType);
        entry.setRelatedEntityId(entityId);
        activityLogRepository.save(entry);
    }
}
