package com.devconnect.service;

import com.devconnect.domain.entity.CodeSubmission;
import com.devconnect.domain.entity.Project;
import com.devconnect.domain.entity.ProjectMember;
import com.devconnect.domain.enums.ProjectRole;
import com.devconnect.domain.enums.ProjectStatus;
import com.devconnect.exception.BadRequestException;
import com.devconnect.exception.ForbiddenException;
import com.devconnect.exception.ResourceNotFoundException;
import com.devconnect.repository.ProjectMemberRepository;
import com.devconnect.repository.ProjectRepository;
import com.devconnect.security.UserPrincipal;
import org.springframework.stereotype.Service;

import java.util.Optional;

@Service
public class ProjectAuthorizationService {

    private final ProjectRepository projectRepository;
    private final ProjectMemberRepository projectMemberRepository;

    public ProjectAuthorizationService(
            ProjectRepository projectRepository,
            ProjectMemberRepository projectMemberRepository) {
        this.projectRepository = projectRepository;
        this.projectMemberRepository = projectMemberRepository;
    }

    public Project requireProject(Long projectId) {
        return projectRepository.findWithOwnerById(projectId)
                .orElseThrow(() -> new ResourceNotFoundException("Project not found"));
    }

    public void requireActiveProject(Project project) {
        if (project.getStatus() == ProjectStatus.ARCHIVED) {
            throw new BadRequestException("Archived projects cannot be modified");
        }
    }

    public Optional<ProjectMember> findMembership(Long projectId, Long userId) {
        return projectMemberRepository.findByProjectIdAndUserId(projectId, userId);
    }

    public void requireProjectAccess(Long projectId, UserPrincipal currentUser) {
        if (currentUser.isAdmin()) {
            return;
        }
        if (!projectMemberRepository.existsByProjectIdAndUserId(projectId, currentUser.getId())) {
            throw new ForbiddenException("You do not have access to this project");
        }
    }

    public ProjectMember requireProjectMember(Long projectId, UserPrincipal currentUser) {
        return projectMemberRepository.findByProjectIdAndUserId(projectId, currentUser.getId())
                .orElseThrow(() -> new ForbiddenException("You are not a member of this project"));
    }

    public void requireProjectLeader(Long projectId, UserPrincipal currentUser) {
        if (currentUser.isAdmin()) {
            return;
        }
        ProjectMember member = requireProjectMember(projectId, currentUser);
        if (member.getProjectRole() != ProjectRole.LEADER) {
            throw new ForbiddenException("Only project leaders can perform this action");
        }
    }

    public ProjectMember validateMemberBelongsToProject(Long projectId, Long userId, String roleLabel) {
        return projectMemberRepository.findByProjectIdAndUserId(projectId, userId)
                .orElseThrow(() -> new BadRequestException(roleLabel + " must be a member of the project"));
    }

    public void validateReviewerAuthorization(CodeSubmission submission, UserPrincipal currentUser) {
        Long projectId = submission.getTask().getProject().getId();
        if (currentUser.isAdmin()) {
            return;
        }
        ProjectMember member = requireProjectMember(projectId, currentUser);
        if (member.getProjectRole() != ProjectRole.REVIEWER && member.getProjectRole() != ProjectRole.LEADER) {
            throw new ForbiddenException("Only assigned reviewers or project leaders can review submissions");
        }
        if (submission.getReviewer() != null
                && !submission.getReviewer().getId().equals(currentUser.getId())
                && member.getProjectRole() != ProjectRole.LEADER) {
            throw new ForbiddenException("This submission is assigned to a different reviewer");
        }
    }
}
