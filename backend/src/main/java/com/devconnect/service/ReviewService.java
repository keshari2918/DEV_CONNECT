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
import com.devconnect.domain.enums.ReviewDecision;
import com.devconnect.domain.enums.SubmissionStatus;
import com.devconnect.domain.enums.TaskStatus;
import com.devconnect.dto.review.CreateReviewCommentRequest;
import com.devconnect.dto.review.CreateReviewRequest;
import com.devconnect.dto.review.ReviewCommentDto;
import com.devconnect.dto.review.ReviewDto;
import com.devconnect.exception.ForbiddenException;
import com.devconnect.exception.ResourceNotFoundException;
import com.devconnect.repository.CodeSubmissionRepository;
import com.devconnect.repository.ReviewCommentRepository;
import com.devconnect.repository.ReviewRepository;
import com.devconnect.repository.TaskRepository;
import com.devconnect.repository.UserRepository;
import com.devconnect.security.UserPrincipal;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;

@Service
public class ReviewService {

    private final ReviewRepository reviewRepository;
    private final ReviewCommentRepository reviewCommentRepository;
    private final CodeSubmissionRepository submissionRepository;
    private final TaskRepository taskRepository;
    private final UserRepository userRepository;
    private final ProjectAuthorizationService authService;
    private final ActivityLogService activityLogService;
    private final NotificationService notificationService;

    public ReviewService(
            ReviewRepository reviewRepository,
            ReviewCommentRepository reviewCommentRepository,
            CodeSubmissionRepository submissionRepository,
            TaskRepository taskRepository,
            UserRepository userRepository,
            ProjectAuthorizationService authService,
            ActivityLogService activityLogService,
            NotificationService notificationService) {
        this.reviewRepository = reviewRepository;
        this.reviewCommentRepository = reviewCommentRepository;
        this.submissionRepository = submissionRepository;
        this.taskRepository = taskRepository;
        this.userRepository = userRepository;
        this.authService = authService;
        this.activityLogService = activityLogService;
        this.notificationService = notificationService;
    }

    @Transactional
    public ReviewDto createReview(Long submissionId, CreateReviewRequest request, UserPrincipal currentUser) {
        CodeSubmission submission = submissionRepository.findDetailedById(submissionId)
                .orElseThrow(() -> new ResourceNotFoundException("Submission not found"));
        Task task = submission.getTask();
        Project project = task.getProject();

        authService.requireActiveProject(project);
        authService.validateReviewerAuthorization(submission, currentUser);

        if (!project.isAllowSelfApproval()
                && submission.getSubmittedBy().getId().equals(currentUser.getId())
                && request.decision() == ReviewDecision.APPROVED) {
            throw new ForbiddenException("Self-approval is disabled for this project");
        }

        User reviewer = userRepository.getReferenceById(currentUser.getId());

        Review review = new Review();
        review.setSubmission(submission);
        review.setReviewer(reviewer);
        review.setDecision(request.decision());
        review.setSummary(request.summary() != null ? request.summary().trim() : null);

        Review savedReview = reviewRepository.save(review);

        List<ReviewCommentDto> comments = new ArrayList<>();
        if (request.initialComment() != null && !request.initialComment().isBlank()) {
            ReviewComment comment = new ReviewComment();
            comment.setReview(savedReview);
            comment.setAuthor(reviewer);
            comment.setCommentText(request.initialComment().trim());
            comments.add(ReviewCommentDto.from(reviewCommentRepository.save(comment)));
        }

        if (request.decision() == ReviewDecision.APPROVED) {
            submission.setStatus(SubmissionStatus.APPROVED);
            task.setStatus(TaskStatus.COMPLETED);
        } else {
            submission.setStatus(SubmissionStatus.CHANGES_REQUESTED);
            task.setStatus(TaskStatus.IN_PROGRESS);
        }
        submissionRepository.save(submission);
        taskRepository.save(task);

        activityLogService.log(
                project,
                reviewer,
                "REVIEW_SUBMITTED",
                "Marked submission v" + submission.getVersionNumber()
                        + " for '" + task.getTitle() + "' as " + request.decision(),
                RelatedEntityType.SUBMISSION,
                submission.getId()
        );

        if (!submission.getSubmittedBy().getId().equals(currentUser.getId())) {
            notificationService.notify(
                    submission.getSubmittedBy(),
                    NotificationEventType.REVIEW_DECISION,
                    "Your submission v" + submission.getVersionNumber() + " for '"
                            + task.getTitle() + "' was marked " + request.decision(),
                    RelatedEntityType.SUBMISSION,
                    submission.getId()
            );
        }

        return ReviewDto.from(savedReview, comments);
    }

    @Transactional
    public ReviewCommentDto addComment(Long reviewId, CreateReviewCommentRequest request, UserPrincipal currentUser) {
        Review review = reviewRepository.findDetailedById(reviewId)
                .orElseThrow(() -> new ResourceNotFoundException("Review not found"));
        CodeSubmission submission = review.getSubmission();
        Task task = submission.getTask();
        Project project = task.getProject();
        Long projectId = project.getId();

        authService.requireActiveProject(project);
        authService.requireProjectAccess(projectId, currentUser);

        boolean isSubmissionAuthor = submission.getSubmittedBy().getId().equals(currentUser.getId());
        boolean isReviewerOrLeader = currentUser.isAdmin()
                || authService.findMembership(projectId, currentUser.getId())
                        .map(m -> m.getProjectRole() == ProjectRole.REVIEWER || m.getProjectRole() == ProjectRole.LEADER)
                        .orElse(false);

        if (!isSubmissionAuthor && !isReviewerOrLeader) {
            throw new ForbiddenException("Only authorized reviewers, project leaders, or the submitter can comment on this review");
        }

        User author = userRepository.getReferenceById(currentUser.getId());
        ReviewComment comment = new ReviewComment();
        comment.setReview(review);
        comment.setAuthor(author);
        comment.setCommentText(request.commentText().trim());

        ReviewComment saved = reviewCommentRepository.save(comment);

        if (!submission.getSubmittedBy().getId().equals(currentUser.getId())) {
            notificationService.notify(
                    submission.getSubmittedBy(),
                    NotificationEventType.REVIEW_COMMENTED,
                    "New review comment on your submission for '" + task.getTitle() + "'",
                    RelatedEntityType.SUBMISSION,
                    submission.getId()
            );
        } else if (!review.getReviewer().getId().equals(currentUser.getId())) {
            notificationService.notify(
                    review.getReviewer(),
                    NotificationEventType.REVIEW_COMMENTED,
                    submission.getSubmittedBy().getName() + " replied to your review on '" + task.getTitle() + "'",
                    RelatedEntityType.SUBMISSION,
                    submission.getId()
            );
        }

        return ReviewCommentDto.from(saved);
    }
}
