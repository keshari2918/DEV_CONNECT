package com.devconnect.controller;

import com.devconnect.dto.PageResponse;
import com.devconnect.dto.submission.AssignReviewerRequest;
import com.devconnect.dto.submission.CreateSubmissionRequest;
import com.devconnect.dto.submission.SubmissionDto;
import com.devconnect.dto.submission.SubmissionSummaryDto;
import com.devconnect.security.SecurityUtils;
import com.devconnect.service.SubmissionService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@Tag(name = "Code Submissions", description = "Submit GitHub PR URLs or code snippets for review")
public class SubmissionController {

    private final SubmissionService submissionService;

    public SubmissionController(SubmissionService submissionService) {
        this.submissionService = submissionService;
    }

    @PostMapping("/api/tasks/{taskId}/submissions")
    @Operation(summary = "Submit a GitHub PR URL or code snippet for a task")
    public ResponseEntity<SubmissionDto> createSubmission(
            @PathVariable Long taskId,
            @Valid @RequestBody CreateSubmissionRequest request) {
        SubmissionDto created = submissionService.createSubmission(taskId, request, SecurityUtils.getCurrentUser());
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @GetMapping("/api/tasks/{taskId}/submissions")
    @Operation(summary = "List submission history for a task")
    public ResponseEntity<PageResponse<SubmissionSummaryDto>> listTaskSubmissions(
            @PathVariable Long taskId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        int safeSize = Math.min(Math.max(size, 1), 100);
        return ResponseEntity.ok(submissionService.listTaskSubmissions(
                taskId, PageRequest.of(Math.max(page, 0), safeSize), SecurityUtils.getCurrentUser()));
    }

    @GetMapping("/api/submissions/{submissionId}")
    @Operation(summary = "Get submission details including reviews and comments")
    public ResponseEntity<SubmissionDto> getSubmission(@PathVariable Long submissionId) {
        return ResponseEntity.ok(submissionService.getSubmission(submissionId, SecurityUtils.getCurrentUser()));
    }

    @PatchMapping("/api/submissions/{submissionId}/reviewer")
    @Operation(summary = "Assign a reviewer to a submission")
    public ResponseEntity<SubmissionSummaryDto> assignReviewer(
            @PathVariable Long submissionId,
            @Valid @RequestBody AssignReviewerRequest request) {
        return ResponseEntity.ok(submissionService.assignReviewer(
                submissionId, request, SecurityUtils.getCurrentUser()));
    }
}
