package com.devconnect.service;

import com.devconnect.domain.entity.ActivityLog;
import com.devconnect.domain.entity.CodeSubmission;
import com.devconnect.domain.entity.Project;
import com.devconnect.domain.entity.ProjectMember;
import com.devconnect.domain.entity.User;
import com.devconnect.domain.enums.NotificationEventType;
import com.devconnect.domain.enums.PlatformRole;
import com.devconnect.domain.enums.ProjectRole;
import com.devconnect.domain.enums.ProjectStatus;
import com.devconnect.domain.enums.RelatedEntityType;
import com.devconnect.domain.enums.TaskStatus;
import com.devconnect.dto.PageResponse;
import com.devconnect.dto.dashboard.MemberContributionDto;
import com.devconnect.dto.dashboard.ProjectMetricsDto;
import com.devconnect.dto.project.*;
import com.devconnect.dto.submission.SubmissionSummaryDto;
import com.devconnect.exception.BadRequestException;
import com.devconnect.exception.ConflictException;
import com.devconnect.exception.ForbiddenException;
import com.devconnect.exception.ResourceNotFoundException;
import com.devconnect.repository.*;
import com.devconnect.security.UserPrincipal;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class ProjectService {

    private final ProjectRepository projectRepository;
    private final ProjectMemberRepository projectMemberRepository;
    private final UserRepository userRepository;
    private final TaskRepository taskRepository;
    private final CodeSubmissionRepository submissionRepository;
    private final ReviewRepository reviewRepository;
    private final ActivityLogRepository activityLogRepository;
    private final ProjectAuthorizationService authService;
    private final ActivityLogService activityLogService;
    private final NotificationService notificationService;

    public ProjectService(
            ProjectRepository projectRepository,
            ProjectMemberRepository projectMemberRepository,
            UserRepository userRepository,
            TaskRepository taskRepository,
            CodeSubmissionRepository submissionRepository,
            ReviewRepository reviewRepository,
            ActivityLogRepository activityLogRepository,
            ProjectAuthorizationService authService,
            ActivityLogService activityLogService,
            NotificationService notificationService) {
        this.projectRepository = projectRepository;
        this.projectMemberRepository = projectMemberRepository;
        this.userRepository = userRepository;
        this.taskRepository = taskRepository;
        this.submissionRepository = submissionRepository;
        this.reviewRepository = reviewRepository;
        this.activityLogRepository = activityLogRepository;
        this.authService = authService;
        this.activityLogService = activityLogService;
        this.notificationService = notificationService;
    }

    @Transactional
    public ProjectSummaryDto createProject(CreateProjectRequest request, UserPrincipal currentUser) {
        if (currentUser.getPlatformRole() != PlatformRole.TEAM_LEADER
                && currentUser.getPlatformRole() != PlatformRole.ADMIN) {
            throw new ForbiddenException("Only Team Leaders or Administrators can create projects");
        }

        User owner = userRepository.findById(currentUser.getId())
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        Project project = new Project();
        project.setName(request.name().trim());
        project.setDescription(request.description() != null ? request.description().trim() : null);
        project.setOwner(owner);
        project.setStatus(ProjectStatus.ACTIVE);
        project.setAllowSelfApproval(Boolean.TRUE.equals(request.allowSelfApproval()));

        Project saved = projectRepository.save(project);

        ProjectMember leaderMember = new ProjectMember();
        leaderMember.setProject(saved);
        leaderMember.setUser(owner);
        leaderMember.setProjectRole(ProjectRole.LEADER);
        projectMemberRepository.save(leaderMember);

        activityLogService.log(
                saved,
                owner,
                "PROJECT_CREATED",
                "Created project '" + saved.getName() + "'",
                RelatedEntityType.PROJECT,
                saved.getId()
        );

        return toSummaryDto(saved, ProjectRole.LEADER);
    }

    @Transactional(readOnly = true)
    public PageResponse<ProjectSummaryDto> listProjects(
            ProjectStatus status,
            String search,
            Pageable pageable,
            UserPrincipal currentUser) {
        String cleanSearch = (search == null || search.isBlank()) ? null : search.trim();
        Page<Project> page = currentUser.isAdmin()
                ? projectRepository.findAllFiltered(status, cleanSearch, pageable)
                : projectRepository.findAccessibleByUser(currentUser.getId(), status, cleanSearch, pageable);

        return PageResponse.from(page, project -> {
            ProjectRole myRole = projectMemberRepository.findByProjectIdAndUserId(project.getId(), currentUser.getId())
                    .map(ProjectMember::getProjectRole)
                    .orElse(null);
            return toSummaryDto(project, myRole);
        });
    }

    @Transactional(readOnly = true)
    public ProjectDetailDto getProjectDetails(Long projectId, UserPrincipal currentUser) {
        Project project = authService.requireProject(projectId);
        authService.requireProjectAccess(projectId, currentUser);

        List<ProjectMember> memberEntities = projectMemberRepository.findByProjectIdOrderByJoinedAtAsc(projectId);
        List<ProjectMemberDto> members = memberEntities.stream()
                .map(ProjectMemberDto::from)
                .toList();

        ProjectRole myRole = memberEntities.stream()
                .filter(m -> m.getUser().getId().equals(currentUser.getId()))
                .map(ProjectMember::getProjectRole)
                .findFirst()
                .orElse(null);

        ProjectMetricsDto metrics = buildProjectMetrics(projectId, memberEntities);

        List<CodeSubmission> recentSubEntities = submissionRepository.findTop5ByTaskProjectIdOrderByCreatedAtDesc(projectId);
        List<SubmissionSummaryDto> recentSubmissions = recentSubEntities.stream()
                .map(SubmissionSummaryDto::from)
                .toList();

        List<ActivityLog> activityEntities = activityLogRepository
                .findByProjectIdOrderByCreatedAtDesc(projectId, PageRequest.of(0, 15))
                .getContent();
        List<ActivityLogDto> recentActivity = activityEntities.stream()
                .map(ActivityLogDto::from)
                .toList();

        return new ProjectDetailDto(
                project.getId(),
                project.getName(),
                project.getDescription(),
                project.getOwner().getId(),
                project.getOwner().getName(),
                project.getStatus(),
                project.isAllowSelfApproval(),
                myRole,
                project.getCreatedAt(),
                project.getUpdatedAt(),
                members,
                metrics,
                recentSubmissions,
                recentActivity
        );
    }

    @Transactional
    public ProjectSummaryDto updateProject(Long projectId, UpdateProjectRequest request, UserPrincipal currentUser) {
        Project project = authService.requireProject(projectId);
        authService.requireProjectLeader(projectId, currentUser);

        project.setName(request.name().trim());
        project.setDescription(request.description() != null ? request.description().trim() : null);
        if (request.status() != null) {
            project.setStatus(request.status());
        }
        if (request.allowSelfApproval() != null) {
            project.setAllowSelfApproval(request.allowSelfApproval());
        }

        Project saved = projectRepository.save(project);
        User actor = userRepository.getReferenceById(currentUser.getId());
        activityLogService.log(
                saved,
                actor,
                "PROJECT_UPDATED",
                "Updated project settings for '" + saved.getName() + "'",
                RelatedEntityType.PROJECT,
                saved.getId()
        );

        ProjectRole myRole = authService.findMembership(projectId, currentUser.getId())
                .map(ProjectMember::getProjectRole)
                .orElse(null);
        return toSummaryDto(saved, myRole);
    }

    @Transactional(readOnly = true)
    public List<ProjectMemberDto> listMembers(Long projectId, UserPrincipal currentUser) {
        authService.requireProject(projectId);
        authService.requireProjectAccess(projectId, currentUser);
        return projectMemberRepository.findByProjectIdOrderByJoinedAtAsc(projectId).stream()
                .map(ProjectMemberDto::from)
                .toList();
    }

    @Transactional
    public ProjectMemberDto addMember(Long projectId, AddProjectMemberRequest request, UserPrincipal currentUser) {
        Project project = authService.requireProject(projectId);
        authService.requireProjectLeader(projectId, currentUser);
        authService.requireActiveProject(project);

        User targetUser = resolveTargetUser(request);
        if (!targetUser.isActive()) {
            throw new BadRequestException("Cannot add an inactive user to a project");
        }
        if (projectMemberRepository.existsByProjectIdAndUserId(projectId, targetUser.getId())) {
            throw new ConflictException("User is already a member of this project");
        }

        ProjectMember member = new ProjectMember();
        member.setProject(project);
        member.setUser(targetUser);
        member.setProjectRole(request.projectRole());
        ProjectMember saved = projectMemberRepository.save(member);

        User actor = userRepository.getReferenceById(currentUser.getId());
        activityLogService.log(
                project,
                actor,
                "MEMBER_ADDED",
                "Added " + targetUser.getName() + " as " + request.projectRole(),
                RelatedEntityType.PROJECT,
                projectId
        );

        if (!targetUser.getId().equals(currentUser.getId())) {
            notificationService.notify(
                    targetUser,
                    NotificationEventType.PROJECT_MEMBER_ADDED,
                    "You were added to project '" + project.getName() + "' as " + request.projectRole(),
                    RelatedEntityType.PROJECT,
                    projectId
            );
        }

        return ProjectMemberDto.from(saved);
    }

    @Transactional
    public ProjectMemberDto updateMemberRole(
            Long projectId,
            Long userId,
            UpdateMemberRoleRequest request,
            UserPrincipal currentUser) {
        Project project = authService.requireProject(projectId);
        authService.requireProjectLeader(projectId, currentUser);
        authService.requireActiveProject(project);

        ProjectMember member = projectMemberRepository.findByProjectIdAndUserId(projectId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Project member not found"));

        if (member.getProjectRole() == ProjectRole.LEADER && request.projectRole() != ProjectRole.LEADER) {
            if (project.getOwner().getId().equals(userId)) {
                throw new BadRequestException("Project owner must retain LEADER role");
            }
            long leaderCount = projectMemberRepository.countByProjectIdAndProjectRole(projectId, ProjectRole.LEADER);
            if (leaderCount <= 1) {
                throw new BadRequestException("Project must have at least one LEADER");
            }
        }

        member.setProjectRole(request.projectRole());
        ProjectMember saved = projectMemberRepository.save(member);

        User actor = userRepository.getReferenceById(currentUser.getId());
        activityLogService.log(
                project,
                actor,
                "MEMBER_ROLE_UPDATED",
                "Updated " + member.getUser().getName() + " role to " + request.projectRole(),
                RelatedEntityType.PROJECT,
                projectId
        );

        return ProjectMemberDto.from(saved);
    }

    @Transactional
    public void removeMember(Long projectId, Long userId, UserPrincipal currentUser) {
        Project project = authService.requireProject(projectId);
        authService.requireProjectLeader(projectId, currentUser);
        authService.requireActiveProject(project);

        if (project.getOwner().getId().equals(userId)) {
            throw new BadRequestException("Project owner cannot be removed from the project");
        }

        ProjectMember member = projectMemberRepository.findByProjectIdAndUserId(projectId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Project member not found"));

        if (member.getProjectRole() == ProjectRole.LEADER) {
            long leaderCount = projectMemberRepository.countByProjectIdAndProjectRole(projectId, ProjectRole.LEADER);
            if (leaderCount <= 1) {
                throw new BadRequestException("Cannot remove the last LEADER from a project");
            }
        }

        taskRepository.unassignUserFromProjectTasks(projectId, userId);
        taskRepository.unassignReviewerFromProjectTasks(projectId, userId);
        projectMemberRepository.delete(member);

        User actor = userRepository.getReferenceById(currentUser.getId());
        activityLogService.log(
                project,
                actor,
                "MEMBER_REMOVED",
                "Removed " + member.getUser().getName() + " from project",
                RelatedEntityType.PROJECT,
                projectId
        );
    }

    public ProjectSummaryDto toSummaryDto(Project project, ProjectRole myRole) {
        int memberCount = projectMemberRepository.findByProjectIdOrderByJoinedAtAsc(project.getId()).size();
        long taskCount = taskRepository.countByProjectId(project.getId());
        return new ProjectSummaryDto(
                project.getId(),
                project.getName(),
                project.getDescription(),
                project.getOwner().getId(),
                project.getOwner().getName(),
                project.getStatus(),
                project.isAllowSelfApproval(),
                memberCount,
                taskCount,
                myRole,
                project.getCreatedAt(),
                project.getUpdatedAt()
        );
    }

    private ProjectMetricsDto buildProjectMetrics(Long projectId, List<ProjectMember> members) {
        long total = taskRepository.countByProjectId(projectId);
        long todo = taskRepository.countByProjectIdAndStatus(projectId, TaskStatus.TODO);
        long inProgress = taskRepository.countByProjectIdAndStatus(projectId, TaskStatus.IN_PROGRESS);
        long inReview = taskRepository.countByProjectIdAndStatus(projectId, TaskStatus.IN_REVIEW);
        long completed = taskRepository.countByProjectIdAndStatus(projectId, TaskStatus.COMPLETED);
        long blocked = taskRepository.countByProjectIdAndStatus(projectId, TaskStatus.BLOCKED);
        long overdue = taskRepository.countOverdueByProjectId(projectId, LocalDate.now());

        Map<Long, long[]> statsByUser = new LinkedHashMap<>();
        Map<Long, String> namesByUser = new LinkedHashMap<>();
        for (ProjectMember m : members) {
            statsByUser.put(m.getUser().getId(), new long[]{0L, 0L});
            namesByUser.put(m.getUser().getId(), m.getUser().getName());
        }

        for (Object[] row : taskRepository.countCompletedTasksByAssignee(projectId)) {
            Long uid = (Long) row[0];
            String name = (String) row[1];
            long count = ((Number) row[2]).longValue();
            namesByUser.putIfAbsent(uid, name);
            statsByUser.computeIfAbsent(uid, k -> new long[]{0L, 0L})[0] = count;
        }

        for (Object[] row : reviewRepository.countReviewsByReviewerInProject(projectId)) {
            Long uid = (Long) row[0];
            String name = (String) row[1];
            long count = ((Number) row[2]).longValue();
            namesByUser.putIfAbsent(uid, name);
            statsByUser.computeIfAbsent(uid, k -> new long[]{0L, 0L})[1] = count;
        }

        List<MemberContributionDto> contributions = statsByUser.entrySet().stream()
                .map(e -> new MemberContributionDto(
                        e.getKey(),
                        namesByUser.get(e.getKey()),
                        e.getValue()[0],
                        e.getValue()[1]
                ))
                .toList();

        return new ProjectMetricsDto(total, todo, inProgress, inReview, completed, blocked, overdue, contributions);
    }

    private User resolveTargetUser(AddProjectMemberRequest request) {
        if (request.userId() != null) {
            return userRepository.findById(request.userId())
                    .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        }
        if (request.email() != null && !request.email().isBlank()) {
            return userRepository.findByEmailIgnoreCase(request.email().trim())
                    .orElseThrow(() -> new ResourceNotFoundException("No user found with email " + request.email()));
        }
        throw new BadRequestException("Either userId or email must be provided");
    }
}
