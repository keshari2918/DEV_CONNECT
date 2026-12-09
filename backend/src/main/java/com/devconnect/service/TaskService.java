package com.devconnect.service;

import com.devconnect.domain.entity.CodeSubmission;
import com.devconnect.domain.entity.Project;
import com.devconnect.domain.entity.ProjectMember;
import com.devconnect.domain.entity.Review;
import com.devconnect.domain.entity.ReviewComment;
import com.devconnect.domain.entity.Task;
import com.devconnect.domain.entity.User;
import com.devconnect.domain.enums.NotificationEventType;
import com.devconnect.domain.enums.ProjectRole;
import com.devconnect.domain.enums.RelatedEntityType;
import com.devconnect.domain.enums.SubmissionStatus;
import com.devconnect.domain.enums.TaskPriority;
import com.devconnect.domain.enums.TaskStatus;
import com.devconnect.dto.PageResponse;
import com.devconnect.dto.task.CreateTaskRequest;
import com.devconnect.dto.task.TaskDto;
import com.devconnect.dto.task.UpdateTaskRequest;
import com.devconnect.dto.task.UpdateTaskStatusRequest;
import com.devconnect.exception.BadRequestException;
import com.devconnect.exception.ForbiddenException;
import com.devconnect.exception.ResourceNotFoundException;
import com.devconnect.repository.CodeSubmissionRepository;
import com.devconnect.repository.ReviewCommentRepository;
import com.devconnect.repository.ReviewRepository;
import com.devconnect.repository.TaskRepository;
import com.devconnect.repository.UserRepository;
import com.devconnect.security.UserPrincipal;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;

@Service
public class TaskService {

    private final TaskRepository taskRepository;
    private final UserRepository userRepository;
    private final CodeSubmissionRepository submissionRepository;
    private final ReviewRepository reviewRepository;
    private final ReviewCommentRepository reviewCommentRepository;
    private final ProjectAuthorizationService authService;
    private final ActivityLogService activityLogService;
    private final NotificationService notificationService;

    public TaskService(
            TaskRepository taskRepository,
            UserRepository userRepository,
            CodeSubmissionRepository submissionRepository,
            ReviewRepository reviewRepository,
            ReviewCommentRepository reviewCommentRepository,
            ProjectAuthorizationService authService,
            ActivityLogService activityLogService,
            NotificationService notificationService) {
        this.taskRepository = taskRepository;
        this.userRepository = userRepository;
        this.submissionRepository = submissionRepository;
        this.reviewRepository = reviewRepository;
        this.reviewCommentRepository = reviewCommentRepository;
        this.authService = authService;
        this.activityLogService = activityLogService;
        this.notificationService = notificationService;
    }

    @Transactional
    public TaskDto createTask(Long projectId, CreateTaskRequest request, UserPrincipal currentUser) {
        Project project = authService.requireProject(projectId);
        authService.requireProjectLeader(projectId, currentUser);
        authService.requireActiveProject(project);

        User creator = userRepository.getReferenceById(currentUser.getId());
        User assignee = resolveProjectAssignee(projectId, request.assigneeId());
        User reviewer = resolveProjectReviewer(projectId, request.reviewerId());

        Task task = new Task();
        task.setProject(project);
        task.setTitle(request.title().trim());
        task.setDescription(request.description() != null ? request.description().trim() : null);
        task.setPriority(request.priority());
        task.setStatus(TaskStatus.TODO);
        task.setAssignee(assignee);
        task.setReviewer(reviewer);
        task.setCreatedBy(creator);
        task.setDueDate(request.dueDate());

        Task saved = taskRepository.save(task);
        activityLogService.log(
                project,
                creator,
                "TASK_CREATED",
                "Created task '" + saved.getTitle() + "'",
                RelatedEntityType.TASK,
                saved.getId()
        );

        if (assignee != null && !assignee.getId().equals(currentUser.getId())) {
            notificationService.notify(
                    assignee,
                    NotificationEventType.TASK_ASSIGNED,
                    "You were assigned task '" + saved.getTitle() + "' in project '" + project.getName() + "'",
                    RelatedEntityType.TASK,
                    saved.getId()
            );
        }

        return toDto(saved);
    }

    @Transactional(readOnly = true)
    public PageResponse<TaskDto> listProjectTasks(
            Long projectId,
            TaskStatus status,
            TaskPriority priority,
            Long assigneeId,
            LocalDate dueBefore,
            LocalDate dueAfter,
            String search,
            Pageable pageable,
            UserPrincipal currentUser) {
        authService.requireProject(projectId);
        authService.requireProjectAccess(projectId, currentUser);

        String cleanSearch = (search == null || search.isBlank()) ? null : search.trim();
        Page<Task> page = taskRepository.findProjectTasks(
                projectId, status, priority, assigneeId, dueBefore, dueAfter, cleanSearch, pageable);
        return PageResponse.from(page, this::toDto);
    }

    @Transactional(readOnly = true)
    public PageResponse<TaskDto> searchAccessibleTasks(
            Long projectId,
            TaskStatus status,
            TaskPriority priority,
            Long assigneeId,
            LocalDate dueBefore,
            String search,
            Pageable pageable,
            UserPrincipal currentUser) {
        String cleanSearch = (search == null || search.isBlank()) ? null : search.trim();
        Page<Task> page = taskRepository.searchAccessibleTasks(
                currentUser.getId(), currentUser.isAdmin(), projectId, status, priority, assigneeId, dueBefore, cleanSearch, pageable);
        return PageResponse.from(page, this::toDto);
    }

    @Transactional(readOnly = true)
    public TaskDto getTask(Long taskId, UserPrincipal currentUser) {
        Task task = taskRepository.findDetailedById(taskId)
                .orElseThrow(() -> new ResourceNotFoundException("Task not found"));
        authService.requireProjectAccess(task.getProject().getId(), currentUser);
        return toDto(task);
    }

    @Transactional
    public TaskDto updateTask(Long taskId, UpdateTaskRequest request, UserPrincipal currentUser) {
        Task task = taskRepository.findDetailedById(taskId)
                .orElseThrow(() -> new ResourceNotFoundException("Task not found"));
        Long projectId = task.getProject().getId();
        authService.requireProjectLeader(projectId, currentUser);
        authService.requireActiveProject(task.getProject());

        Long previousAssigneeId = task.getAssignee() != null ? task.getAssignee().getId() : null;
        User newAssignee = resolveProjectAssignee(projectId, request.assigneeId());
        User newReviewer = resolveProjectReviewer(projectId, request.reviewerId());

        task.setTitle(request.title().trim());
        task.setDescription(request.description() != null ? request.description().trim() : null);
        task.setPriority(request.priority());
        if (request.status() != null) {
            task.setStatus(request.status());
        }
        task.setAssignee(newAssignee);
        task.setReviewer(newReviewer);
        task.setDueDate(request.dueDate());

        Task saved = taskRepository.save(task);
        User actor = userRepository.getReferenceById(currentUser.getId());
        activityLogService.log(
                task.getProject(),
                actor,
                "TASK_UPDATED",
                "Updated task '" + saved.getTitle() + "'",
                RelatedEntityType.TASK,
                saved.getId()
        );

        if (newAssignee != null
                && !newAssignee.getId().equals(previousAssigneeId)
                && !newAssignee.getId().equals(currentUser.getId())) {
            notificationService.notify(
                    newAssignee,
                    NotificationEventType.TASK_ASSIGNED,
                    "You were assigned task '" + saved.getTitle() + "' in project '" + task.getProject().getName() + "'",
                    RelatedEntityType.TASK,
                    saved.getId()
            );
        }

        return toDto(saved);
    }

    @Transactional
    public TaskDto updateTaskStatus(Long taskId, UpdateTaskStatusRequest request, UserPrincipal currentUser) {
        Task task = taskRepository.findDetailedById(taskId)
                .orElseThrow(() -> new ResourceNotFoundException("Task not found"));
        Long projectId = task.getProject().getId();
        authService.requireProjectAccess(projectId, currentUser);
        authService.requireActiveProject(task.getProject());

        boolean isLeaderOrAdmin = currentUser.isAdmin()
                || authService.findMembership(projectId, currentUser.getId())
                        .map(m -> m.getProjectRole() == ProjectRole.LEADER)
                        .orElse(false);
        boolean isAssignee = task.getAssignee() != null
                && task.getAssignee().getId().equals(currentUser.getId());

        if (!isLeaderOrAdmin && !isAssignee) {
            throw new ForbiddenException("Only the task assignee or a project leader can update task status");
        }

        TaskStatus previousStatus = task.getStatus();
        task.setStatus(request.status());
        Task saved = taskRepository.save(task);

        User actor = userRepository.getReferenceById(currentUser.getId());
        activityLogService.log(
                task.getProject(),
                actor,
                "TASK_STATUS_CHANGED",
                "Changed task '" + saved.getTitle() + "' status from " + previousStatus + " to " + request.status(),
                RelatedEntityType.TASK,
                saved.getId()
        );

        return toDto(saved);
    }

    @Transactional
    public void deleteTask(Long taskId, UserPrincipal currentUser) {
        Task task = taskRepository.findDetailedById(taskId)
                .orElseThrow(() -> new ResourceNotFoundException("Task not found"));
        Long projectId = task.getProject().getId();
        authService.requireProjectLeader(projectId, currentUser);
        authService.requireActiveProject(task.getProject());

        List<CodeSubmission> submissions = submissionRepository
                .findByTaskIdOrderByVersionNumberDescCreatedAtDesc(taskId, Pageable.unpaged())
                .getContent();
        for (CodeSubmission submission : submissions) {
            List<Review> reviews = reviewRepository.findBySubmissionIdOrderByReviewedAtDesc(submission.getId());
            for (Review review : reviews) {
                List<ReviewComment> comments = reviewCommentRepository.findByReviewIdOrderByCreatedAtAsc(review.getId());
                reviewCommentRepository.deleteAll(comments);
            }
            reviewRepository.deleteAll(reviews);
        }
        submissionRepository.deleteAll(submissions);
        taskRepository.delete(task);

        User actor = userRepository.getReferenceById(currentUser.getId());
        activityLogService.log(
                task.getProject(),
                actor,
                "TASK_DELETED",
                "Deleted task '" + task.getTitle() + "'",
                RelatedEntityType.PROJECT,
                projectId
        );
    }

    public TaskDto toDto(Task task) {
        List<CodeSubmission> latest = submissionRepository
                .findByTaskIdOrderByVersionNumberDescCreatedAtDesc(task.getId(), Pageable.ofSize(1))
                .getContent();
        int count = submissionRepository.countByTaskId(task.getId());
        SubmissionStatus latestStatus = latest.isEmpty() ? null : latest.get(0).getStatus();
        return TaskDto.from(task, count, latestStatus);
    }

    private User resolveProjectAssignee(Long projectId, Long assigneeId) {
        if (assigneeId == null) {
            return null;
        }
        ProjectMember member = authService.validateMemberBelongsToProject(projectId, assigneeId, "Assignee");
        return member.getUser();
    }

    private User resolveProjectReviewer(Long projectId, Long reviewerId) {
        if (reviewerId == null) {
            return null;
        }
        ProjectMember member = authService.validateMemberBelongsToProject(projectId, reviewerId, "Reviewer");
        if (member.getProjectRole() != ProjectRole.REVIEWER && member.getProjectRole() != ProjectRole.LEADER) {
            throw new BadRequestException("Designated reviewer must have REVIEWER or LEADER role in the project");
        }
        return member.getUser();
    }
}
