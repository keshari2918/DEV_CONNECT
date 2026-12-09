package com.devconnect;

import com.devconnect.domain.entity.Project;
import com.devconnect.domain.entity.Task;
import com.devconnect.domain.entity.User;
import com.devconnect.domain.enums.PlatformRole;
import com.devconnect.domain.enums.ProjectStatus;
import com.devconnect.domain.enums.SubmissionType;
import com.devconnect.dto.submission.CreateSubmissionRequest;
import com.devconnect.exception.BadRequestException;
import com.devconnect.repository.*;
import com.devconnect.security.UserPrincipal;
import com.devconnect.service.ActivityLogService;
import com.devconnect.service.NotificationService;
import com.devconnect.service.ProjectAuthorizationService;
import com.devconnect.service.SubmissionService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class SubmissionServiceUnitTest {

    @Mock
    private CodeSubmissionRepository submissionRepository;
    @Mock
    private TaskRepository taskRepository;
    @Mock
    private UserRepository userRepository;
    @Mock
    private ProjectMemberRepository projectMemberRepository;
    @Mock
    private ReviewRepository reviewRepository;
    @Mock
    private ReviewCommentRepository reviewCommentRepository;
    @Mock
    private ProjectAuthorizationService authService;
    @Mock
    private ActivityLogService activityLogService;
    @Mock
    private NotificationService notificationService;

    @InjectMocks
    private SubmissionService submissionService;

    @Test
    void rejectsOversizedCodeSnippet() {
        User admin = new User();
        admin.setId(1L);
        admin.setName("Admin");
        admin.setEmail("admin@test.com");
        admin.setPasswordHash("hash");
        admin.setPlatformRole(PlatformRole.ADMIN);
        UserPrincipal principal = new UserPrincipal(admin);

        Project project = new Project();
        project.setId(10L);
        project.setStatus(ProjectStatus.ACTIVE);

        Task task = new Task();
        task.setId(20L);
        task.setProject(project);

        when(taskRepository.findDetailedById(20L)).thenReturn(Optional.of(task));

        String oversized = "a".repeat(50_001);
        CreateSubmissionRequest req = new CreateSubmissionRequest(
                SubmissionType.CODE_SNIPPET,
                null,
                null,
                oversized,
                "Too large",
                null
        );

        assertThatThrownBy(() -> submissionService.createSubmission(20L, req, principal))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("maximum limit");
    }

    @Test
    void rejectsNonGitHubPullRequestUrl() {
        User admin = new User();
        admin.setId(1L);
        admin.setName("Admin");
        admin.setEmail("admin@test.com");
        admin.setPasswordHash("hash");
        admin.setPlatformRole(PlatformRole.ADMIN);
        UserPrincipal principal = new UserPrincipal(admin);

        Project project = new Project();
        project.setId(10L);
        project.setStatus(ProjectStatus.ACTIVE);

        Task task = new Task();
        task.setId(20L);
        task.setProject(project);

        when(taskRepository.findDetailedById(20L)).thenReturn(Optional.of(task));

        CreateSubmissionRequest req = new CreateSubmissionRequest(
                SubmissionType.GITHUB_URL,
                null,
                "https://gitlab.com/org/repo/-/merge_requests/1",
                null,
                "Wrong host",
                null
        );

        assertThatThrownBy(() -> submissionService.createSubmission(20L, req, principal))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("github.com");
    }
}
