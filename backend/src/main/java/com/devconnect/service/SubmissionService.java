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
import com.devconnect.domain.enums.SubmissionType;
import com.devconnect.domain.enums.TaskStatus;
import com.devconnect.dto.PageResponse;
import com.devconnect.dto.review.ReviewCommentDto;
import com.devconnect.dto.review.ReviewDto;
import com.devconnect.dto.submission.AssignReviewerRequest;
import com.devconnect.dto.submission.CreateSubmissionRequest;
import com.devconnect.dto.submission.SubmissionDto;
import com.devconnect.dto.submission.SubmissionSummaryDto;
import com.devconnect.exception.BadRequestException;
import com.devconnect.exception.ForbiddenException;
import com.devconnect.exception.ResourceNotFoundException;
import com.devconnect.repository.*;
import com.devconnect.security.UserPrincipal;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.net.URI;
import java.net.URISyntaxException;
import java.util.List;
import java.util.Map;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

@Service
public class SubmissionService {

    private static final int MAX_CODE_CONTENT_LENGTH = 50_000;
    private static final Pattern GITHUB_PR_PATH = Pattern.compile("^/[A-Za-z0-9._-]+/[A-Za-z0-9._-]+/pull/\\d+/?$");
    private static final Pattern GITHUB_REPO_PATH = Pattern.compile("^/[A-Za-z0-9._-]+/[A-Za-z0-9._-]+/?$");

    private final CodeSubmissionRepository submissionRepository;
    private final TaskRepository taskRepository;
    private final UserRepository userRepository;
    private final ProjectMemberRepository projectMemberRepository;
    private final ReviewRepository reviewRepository;
    private final ReviewCommentRepository reviewCommentRepository;
    private final ProjectAuthorizationService authService;
    private final ActivityLogService activityLogService;
    private final NotificationService notificationService;

    public SubmissionService(
            CodeSubmissionRepository submissionRepository,
            TaskRepository taskRepository,
            UserRepository userRepository,
            ProjectMemberRepository projectMemberRepository,
            ReviewRepository reviewRepository,
            ReviewCommentRepository reviewCommentRepository,
            ProjectAuthorizationService authService,
            ActivityLogService activityLogService,
            NotificationService notificationService) {
        this.submissionRepository = submissionRepository;
        this.taskRepository = taskRepository;
        this.userRepository = userRepository;
        this.projectMemberRepository = projectMemberRepository;
        this.reviewRepository = reviewRepository;
        this.reviewCommentRepository = reviewCommentRepository;
        this.authService = authService;
        this.activityLogService = activityLogService;
        this.notificationService = notificationService;
    }

    @Transactional
    public SubmissionDto createSubmission(Long taskId, CreateSubmissionRequest request, UserPrincipal currentUser) {
        Task task = taskRepository.findDetailedById(taskId)
                .orElseThrow(() -> new ResourceNotFoundException("Task not found"));
        Project project = task.getProject();
        Long projectId = project.getId();

        authService.requireProjectAccess(projectId, currentUser);
        authService.requireActiveProject(project);
        validateSubmitterPermission(task, currentUser);
        validateSubmissionPayload(request);

        User submitter = userRepository.getReferenceById(currentUser.getId());
        User reviewer = resolveReviewer(projectId, request.reviewerId(), task.getReviewer());

        int nextVersion = submissionRepository.countByTaskId(taskId) + 1;

        CodeSubmission submission = new CodeSubmission();
        submission.setTask(task);
        submission.setSubmittedBy(submitter);
        submission.setReviewer(reviewer);
        submission.setVersionNumber(nextVersion);
        submission.setSubmissionType(request.submissionType());
        submission.setRepositoryUrl(trimToNull(request.repositoryUrl()));
        submission.setPullRequestUrl(trimToNull(request.pullRequestUrl()));
        submission.setCodeContent(request.submissionType() == SubmissionType.CODE_SNIPPET ? request.codeContent() : null);
        submission.setDescription(trimToNull(request.description()));
        submission.setStatus(SubmissionStatus.PENDING);

        CodeSubmission saved = submissionRepository.save(submission);

        if (task.getStatus() != TaskStatus.COMPLETED) {
            task.setStatus(TaskStatus.IN_REVIEW);
            taskRepository.save(task);
        }

        activityLogService.log(
                project,
                submitter,
                "SUBMISSION_CREATED",
                "Submitted v" + nextVersion + " for task '" + task.getTitle() + "'",
                RelatedEntityType.SUBMISSION,
                saved.getId()
        );

        notifyReviewersOnSubmission(project, task, saved, reviewer, currentUser.getId());

        return SubmissionDto.from(saved, List.of());
    }

    @Transactional(readOnly = true)
    public PageResponse<SubmissionSummaryDto> listTaskSubmissions(
            Long taskId,
            Pageable pageable,
            UserPrincipal currentUser) {
        Task task = taskRepository.findDetailedById(taskId)
                .orElseThrow(() -> new ResourceNotFoundException("Task not found"));
        authService.requireProjectAccess(task.getProject().getId(), currentUser);

        Page<CodeSubmission> page = submissionRepository
                .findByTaskIdOrderByVersionNumberDescCreatedAtDesc(taskId, pageable);
        return PageResponse.from(page, SubmissionSummaryDto::from);
    }

    @Transactional(readOnly = true)
    public SubmissionDto getSubmission(Long submissionId, UserPrincipal currentUser) {
        CodeSubmission submission = submissionRepository.findDetailedById(submissionId)
                .orElseThrow(() -> new ResourceNotFoundException("Submission not found"));
        authService.requireProjectAccess(submission.getTask().getProject().getId(), currentUser);

        List<Review> reviews = reviewRepository.findBySubmissionIdOrderByReviewedAtDesc(submissionId);
        List<Long> reviewIds = reviews.stream().map(Review::getId).toList();
        Map<Long, List<ReviewCommentDto>> commentsByReview = reviewIds.isEmpty()
                ? Map.of()
                : reviewCommentRepository.findByReviewIdInOrderByCreatedAtAsc(reviewIds).stream()
                        .map(ReviewCommentDto::from)
                        .collect(Collectors.groupingBy(ReviewCommentDto::reviewId));

        List<ReviewDto> reviewDtos = reviews.stream()
                .map(r -> ReviewDto.from(r, commentsByReview.getOrDefault(r.getId(), List.of())))
                .toList();

        return SubmissionDto.from(submission, reviewDtos);
    }

    @Transactional
    public SubmissionSummaryDto assignReviewer(
            Long submissionId,
            AssignReviewerRequest request,
            UserPrincipal currentUser) {
        CodeSubmission submission = submissionRepository.findDetailedById(submissionId)
                .orElseThrow(() -> new ResourceNotFoundException("Submission not found"));
        Project project = submission.getTask().getProject();
        authService.requireProjectLeader(project.getId(), currentUser);
        authService.requireActiveProject(project);

        ProjectMember reviewerMember = authService
                .validateMemberBelongsToProject(project.getId(), request.reviewerId(), "Reviewer");
        if (reviewerMember.getProjectRole() != ProjectRole.REVIEWER
                && reviewerMember.getProjectRole() != ProjectRole.LEADER) {
            throw new BadRequestException("Assigned reviewer must have REVIEWER or LEADER role in the project");
        }

        submission.setReviewer(reviewerMember.getUser());
        CodeSubmission saved = submissionRepository.save(submission);

        if (!reviewerMember.getUser().getId().equals(currentUser.getId())) {
            notificationService.notify(
                    reviewerMember.getUser(),
                    NotificationEventType.REVIEW_REQUESTED,
                    "You were assigned to review submission v" + saved.getVersionNumber()
                            + " for task '" + submission.getTask().getTitle() + "'",
                    RelatedEntityType.SUBMISSION,
                    saved.getId()
            );
        }

        return SubmissionSummaryDto.from(saved);
    }

    private void validateSubmitterPermission(Task task, UserPrincipal currentUser) {
        if (currentUser.isAdmin()) {
            return;
        }
        ProjectMember member = authService.requireProjectMember(task.getProject().getId(), currentUser);
        if (member.getProjectRole() == ProjectRole.LEADER) {
            return;
        }
        if (task.getAssignee() != null) {
            if (!task.getAssignee().getId().equals(currentUser.getId())) {
                throw new ForbiddenException("Only the task assignee or a project leader can submit code for this task");
            }
            return;
        }
        if (member.getProjectRole() != ProjectRole.DEVELOPER) {
            throw new ForbiddenException("Only project developers or leaders can submit code");
        }
    }

    private void validateSubmissionPayload(CreateSubmissionRequest request) {
        String repoUrl = trimToNull(request.repositoryUrl());
        if (repoUrl != null) {
            validateGitHubUrl(repoUrl, false, "Repository URL must be a valid https://github.com/<owner>/<repo> URL");
        }

        if (request.submissionType() == SubmissionType.GITHUB_URL) {
            String prUrl = trimToNull(request.pullRequestUrl());
            if (prUrl == null) {
                throw new BadRequestException("Pull request URL is required for GITHUB_URL submissions");
            }
            validateGitHubUrl(prUrl, true, "Pull request URL must be a valid https://github.com/<owner>/<repo>/pull/<number> URL");
        } else if (request.submissionType() == SubmissionType.CODE_SNIPPET) {
            if (request.codeContent() == null || request.codeContent().isBlank()) {
                throw new BadRequestException("Code content is required for CODE_SNIPPET submissions");
            }
            if (request.codeContent().length() > MAX_CODE_CONTENT_LENGTH) {
                throw new BadRequestException("Code content exceeds maximum limit of " + MAX_CODE_CONTENT_LENGTH + " characters");
            }
        }
    }

    private void validateGitHubUrl(String rawUrl, boolean requirePullPath, String errorMessage) {
        try {
            URI uri = new URI(rawUrl);
            if (!"https".equalsIgnoreCase(uri.getScheme())) {
                throw new BadRequestException(errorMessage);
            }
            String host = uri.getHost();
            if (host == null || (!host.equalsIgnoreCase("github.com") && !host.equalsIgnoreCase("www.github.com"))) {
                throw new BadRequestException(errorMessage);
            }
            String path = uri.getPath();
            if (path == null) {
                throw new BadRequestException(errorMessage);
            }
            Pattern expected = requirePullPath ? GITHUB_PR_PATH : GITHUB_REPO_PATH;
            if (!expected.matcher(path).matches()) {
                throw new BadRequestException(errorMessage);
            }
        } catch (URISyntaxException ex) {
            throw new BadRequestException(errorMessage);
        }
    }

    private User resolveReviewer(Long projectId, Long requestedReviewerId, User taskDefaultReviewer) {
        if (requestedReviewerId != null) {
            ProjectMember member = authService
                    .validateMemberBelongsToProject(projectId, requestedReviewerId, "Reviewer");
            if (member.getProjectRole() != ProjectRole.REVIEWER && member.getProjectRole() != ProjectRole.LEADER) {
                throw new BadRequestException("Selected reviewer must have REVIEWER or LEADER role in the project");
            }
            return member.getUser();
        }
        return taskDefaultReviewer;
    }

    private void notifyReviewersOnSubmission(
            Project project,
            Task task,
            CodeSubmission submission,
            User assignedReviewer,
            Long actorId) {
        String message = "New submission v" + submission.getVersionNumber()
                + " awaiting review for task '" + task.getTitle() + "'";
        if (assignedReviewer != null) {
            if (!assignedReviewer.getId().equals(actorId)) {
                notificationService.notify(
                        assignedReviewer,
                        NotificationEventType.REVIEW_REQUESTED,
                        message,
                        RelatedEntityType.SUBMISSION,
                        submission.getId()
                );
            }
            return;
        }
        List<Long> reviewerIds = projectMemberRepository.findUserIdsByProjectIdAndRoles(
                project.getId(), List.of(ProjectRole.REVIEWER, ProjectRole.LEADER));
        notificationService.notifyUserIds(
                reviewerIds,
                actorId,
                NotificationEventType.REVIEW_REQUESTED,
                message,
                RelatedEntityType.SUBMISSION,
                submission.getId()
        );
    }

    private String trimToNull(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
