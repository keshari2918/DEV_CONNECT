package com.devconnect.service;

import com.devconnect.domain.entity.CodeSubmission;
import com.devconnect.domain.entity.Project;
import com.devconnect.domain.entity.ProjectMember;
import com.devconnect.domain.enums.ProjectRole;
import com.devconnect.domain.enums.ProjectStatus;
import com.devconnect.domain.enums.SubmissionStatus;
import com.devconnect.domain.enums.TaskStatus;
import com.devconnect.dto.dashboard.AdminOverviewDto;
import com.devconnect.dto.dashboard.UserDashboardDto;
import com.devconnect.dto.project.ProjectSummaryDto;
import com.devconnect.dto.submission.SubmissionSummaryDto;
import com.devconnect.dto.task.TaskDto;
import com.devconnect.repository.*;
import com.devconnect.security.UserPrincipal;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class DashboardService {

    private final ProjectRepository projectRepository;
    private final ProjectMemberRepository projectMemberRepository;
    private final TaskRepository taskRepository;
    private final CodeSubmissionRepository submissionRepository;
    private final ReviewRepository reviewRepository;
    private final UserRepository userRepository;
    private final NotificationRepository notificationRepository;
    private final ProjectService projectService;
    private final TaskService taskService;

    public DashboardService(
            ProjectRepository projectRepository,
            ProjectMemberRepository projectMemberRepository,
            TaskRepository taskRepository,
            CodeSubmissionRepository submissionRepository,
            ReviewRepository reviewRepository,
            UserRepository userRepository,
            NotificationRepository notificationRepository,
            ProjectService projectService,
            TaskService taskService) {
        this.projectRepository = projectRepository;
        this.projectMemberRepository = projectMemberRepository;
        this.taskRepository = taskRepository;
        this.submissionRepository = submissionRepository;
        this.reviewRepository = reviewRepository;
        this.userRepository = userRepository;
        this.notificationRepository = notificationRepository;
        this.projectService = projectService;
        this.taskService = taskService;
    }

    @Transactional(readOnly = true)
    public UserDashboardDto getUserDashboard(UserPrincipal currentUser) {
        List<ProjectSummaryDto> projects;
        if (currentUser.isAdmin()) {
            projects = projectRepository.findAllFiltered(null, null, PageRequest.of(0, 10))
                    .getContent()
                    .stream()
                    .map(p -> projectService.toSummaryDto(p, ProjectRole.LEADER))
                    .toList();
        } else {
            List<ProjectMember> memberships = projectMemberRepository.findByUserId(currentUser.getId());
            projects = memberships.stream()
                    .map(pm -> projectService.toSummaryDto(pm.getProject(), pm.getProjectRole()))
                    .toList();
        }

        List<TaskDto> assignedTasks = taskRepository
                .findTop10ByAssigneeIdAndStatusNotOrderByDueDateAscCreatedAtDesc(
                        currentUser.getId(), TaskStatus.COMPLETED)
                .stream()
                .map(taskService::toDto)
                .toList();

        List<CodeSubmission> pendingSubs = submissionRepository
                .findPendingReviewsForUser(currentUser.getId(), SubmissionStatus.PENDING);
        List<SubmissionSummaryDto> pendingReviews = pendingSubs.stream()
                .map(SubmissionSummaryDto::from)
                .toList();

        long unreadNotifications = notificationRepository.countByRecipientIdAndReadFalse(currentUser.getId());

        return new UserDashboardDto(
                projects.size(),
                assignedTasks.size(),
                pendingReviews.size(),
                unreadNotifications,
                projects,
                assignedTasks,
                pendingReviews
        );
    }

    @Transactional(readOnly = true)
    public AdminOverviewDto getAdminOverview() {
        long totalUsers = userRepository.count();
        long totalProjects = projectRepository.count();
        long activeProjects = projectRepository.countByStatus(ProjectStatus.ACTIVE);
        long archivedProjects = projectRepository.countByStatus(ProjectStatus.ARCHIVED);
        long totalTasks = taskRepository.count();
        long totalSubmissions = submissionRepository.count();
        long totalReviews = reviewRepository.count();

        return new AdminOverviewDto(
                totalUsers,
                totalProjects,
                activeProjects,
                archivedProjects,
                totalTasks,
                totalSubmissions,
                totalReviews
        );
    }
}
