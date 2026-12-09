package com.devconnect.controller;

import com.devconnect.domain.enums.ProjectStatus;
import com.devconnect.dto.PageResponse;
import com.devconnect.dto.project.*;
import com.devconnect.security.SecurityUtils;
import com.devconnect.service.ProjectService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/projects")
@Tag(name = "Projects", description = "Project workspaces and team membership")
public class ProjectController {

    private final ProjectService projectService;

    public ProjectController(ProjectService projectService) {
        this.projectService = projectService;
    }

    @PostMapping
    @Operation(summary = "Create a new project")
    public ResponseEntity<ProjectSummaryDto> createProject(@Valid @RequestBody CreateProjectRequest request) {
        ProjectSummaryDto created = projectService.createProject(request, SecurityUtils.getCurrentUser());
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @GetMapping
    @Operation(summary = "List accessible projects with pagination and filtering")
    public ResponseEntity<PageResponse<ProjectSummaryDto>> listProjects(
            @RequestParam(required = false) ProjectStatus status,
            @RequestParam(required = false) String search,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "12") int size,
            @RequestParam(defaultValue = "updatedAt") String sortBy,
            @RequestParam(defaultValue = "desc") String sortDir) {
        int safeSize = Math.min(Math.max(size, 1), 100);
        String safeSort = switch (sortBy) {
            case "name", "createdAt", "updatedAt", "status" -> sortBy;
            default -> "updatedAt";
        };
        Sort sort = "asc".equalsIgnoreCase(sortDir) ? Sort.by(safeSort).ascending() : Sort.by(safeSort).descending();
        PageRequest pageable = PageRequest.of(Math.max(page, 0), safeSize, sort);
        return ResponseEntity.ok(projectService.listProjects(status, search, pageable, SecurityUtils.getCurrentUser()));
    }

    @GetMapping("/{projectId}")
    @Operation(summary = "Get project details, members, metrics, and recent activity")
    public ResponseEntity<ProjectDetailDto> getProject(@PathVariable Long projectId) {
        return ResponseEntity.ok(projectService.getProjectDetails(projectId, SecurityUtils.getCurrentUser()));
    }

    @PutMapping("/{projectId}")
    @Operation(summary = "Update project details or status")
    public ResponseEntity<ProjectSummaryDto> updateProject(
            @PathVariable Long projectId,
            @Valid @RequestBody UpdateProjectRequest request) {
        return ResponseEntity.ok(projectService.updateProject(projectId, request, SecurityUtils.getCurrentUser()));
    }

    @GetMapping("/{projectId}/members")
    @Operation(summary = "List project members")
    public ResponseEntity<List<ProjectMemberDto>> listMembers(@PathVariable Long projectId) {
        return ResponseEntity.ok(projectService.listMembers(projectId, SecurityUtils.getCurrentUser()));
    }

    @PostMapping("/{projectId}/members")
    @Operation(summary = "Add a registered user as a project member")
    public ResponseEntity<ProjectMemberDto> addMember(
            @PathVariable Long projectId,
            @Valid @RequestBody AddProjectMemberRequest request) {
        ProjectMemberDto member = projectService.addMember(projectId, request, SecurityUtils.getCurrentUser());
        return ResponseEntity.status(HttpStatus.CREATED).body(member);
    }

    @PatchMapping("/{projectId}/members/{userId}")
    @Operation(summary = "Update a project member's role")
    public ResponseEntity<ProjectMemberDto> updateMemberRole(
            @PathVariable Long projectId,
            @PathVariable Long userId,
            @Valid @RequestBody UpdateMemberRoleRequest request) {
        return ResponseEntity.ok(projectService.updateMemberRole(projectId, userId, request, SecurityUtils.getCurrentUser()));
    }

    @DeleteMapping("/{projectId}/members/{userId}")
    @Operation(summary = "Remove a member from a project")
    public ResponseEntity<Void> removeMember(@PathVariable Long projectId, @PathVariable Long userId) {
        projectService.removeMember(projectId, userId, SecurityUtils.getCurrentUser());
        return ResponseEntity.noContent().build();
    }
}
