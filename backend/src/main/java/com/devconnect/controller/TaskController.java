package com.devconnect.controller;

import com.devconnect.domain.enums.TaskPriority;
import com.devconnect.domain.enums.TaskStatus;
import com.devconnect.dto.PageResponse;
import com.devconnect.dto.task.CreateTaskRequest;
import com.devconnect.dto.task.TaskDto;
import com.devconnect.dto.task.UpdateTaskRequest;
import com.devconnect.dto.task.UpdateTaskStatusRequest;
import com.devconnect.security.SecurityUtils;
import com.devconnect.service.TaskService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;

@RestController
@Tag(name = "Tasks", description = "Project task creation, assignment, filtering, and status updates")
public class TaskController {

    private final TaskService taskService;

    public TaskController(TaskService taskService) {
        this.taskService = taskService;
    }

    @PostMapping("/api/projects/{projectId}/tasks")
    @Operation(summary = "Create a task in a project")
    public ResponseEntity<TaskDto> createTask(
            @PathVariable Long projectId,
            @Valid @RequestBody CreateTaskRequest request) {
        TaskDto created = taskService.createTask(projectId, request, SecurityUtils.getCurrentUser());
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @GetMapping("/api/projects/{projectId}/tasks")
    @Operation(summary = "List and filter tasks in a project")
    public ResponseEntity<PageResponse<TaskDto>> listProjectTasks(
            @PathVariable Long projectId,
            @RequestParam(required = false) TaskStatus status,
            @RequestParam(required = false) TaskPriority priority,
            @RequestParam(required = false) Long assigneeId,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate dueBefore,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate dueAfter,
            @RequestParam(required = false) String search,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(defaultValue = "createdAt") String sortBy,
            @RequestParam(defaultValue = "desc") String sortDir) {
        PageRequest pageable = buildPageable(page, size, sortBy, sortDir);
        return ResponseEntity.ok(taskService.listProjectTasks(
                projectId, status, priority, assigneeId, dueBefore, dueAfter, search, pageable, SecurityUtils.getCurrentUser()));
    }

    @GetMapping("/api/tasks")
    @Operation(summary = "Search and filter accessible tasks across all projects")
    public ResponseEntity<PageResponse<TaskDto>> searchTasks(
            @RequestParam(required = false) Long projectId,
            @RequestParam(required = false) TaskStatus status,
            @RequestParam(required = false) TaskPriority priority,
            @RequestParam(required = false) Long assigneeId,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate dueBefore,
            @RequestParam(required = false) String search,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(defaultValue = "updatedAt") String sortBy,
            @RequestParam(defaultValue = "desc") String sortDir) {
        PageRequest pageable = buildPageable(page, size, sortBy, sortDir);
        return ResponseEntity.ok(taskService.searchAccessibleTasks(
                projectId, status, priority, assigneeId, dueBefore, search, pageable, SecurityUtils.getCurrentUser()));
    }

    @GetMapping("/api/tasks/{taskId}")
    @Operation(summary = "Get task details")
    public ResponseEntity<TaskDto> getTask(@PathVariable Long taskId) {
        return ResponseEntity.ok(taskService.getTask(taskId, SecurityUtils.getCurrentUser()));
    }

    @PutMapping("/api/tasks/{taskId}")
    @Operation(summary = "Update a task")
    public ResponseEntity<TaskDto> updateTask(
            @PathVariable Long taskId,
            @Valid @RequestBody UpdateTaskRequest request) {
        return ResponseEntity.ok(taskService.updateTask(taskId, request, SecurityUtils.getCurrentUser()));
    }

    @PatchMapping("/api/tasks/{taskId}/status")
    @Operation(summary = "Update task status")
    public ResponseEntity<TaskDto> updateTaskStatus(
            @PathVariable Long taskId,
            @Valid @RequestBody UpdateTaskStatusRequest request) {
        return ResponseEntity.ok(taskService.updateTaskStatus(taskId, request, SecurityUtils.getCurrentUser()));
    }

    @DeleteMapping("/api/tasks/{taskId}")
    @Operation(summary = "Delete a task")
    public ResponseEntity<Void> deleteTask(@PathVariable Long taskId) {
        taskService.deleteTask(taskId, SecurityUtils.getCurrentUser());
        return ResponseEntity.noContent().build();
    }

    private PageRequest buildPageable(int page, int size, String sortBy, String sortDir) {
        int safeSize = Math.min(Math.max(size, 1), 100);
        String safeSort = switch (sortBy) {
            case "title", "priority", "status", "dueDate", "createdAt", "updatedAt" -> sortBy;
            default -> "createdAt";
        };
        Sort sort = "asc".equalsIgnoreCase(sortDir)
                ? Sort.by(safeSort).ascending().and(Sort.by("id").ascending())
                : Sort.by(safeSort).descending().and(Sort.by("id").descending());
        return PageRequest.of(Math.max(page, 0), safeSize, sort);
    }
}
