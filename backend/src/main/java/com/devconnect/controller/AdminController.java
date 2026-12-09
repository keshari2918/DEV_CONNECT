package com.devconnect.controller;

import com.devconnect.domain.enums.PlatformRole;
import com.devconnect.dto.PageResponse;
import com.devconnect.dto.auth.AdminUpdateUserRequest;
import com.devconnect.dto.auth.UserDto;
import com.devconnect.dto.dashboard.AdminOverviewDto;
import com.devconnect.security.SecurityUtils;
import com.devconnect.service.DashboardService;
import com.devconnect.service.UserService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasRole('ADMIN')")
@Tag(name = "Admin", description = "Platform administration and user management")
public class AdminController {

    private final UserService userService;
    private final DashboardService dashboardService;

    public AdminController(UserService userService, DashboardService dashboardService) {
        this.userService = userService;
        this.dashboardService = dashboardService;
    }

    @GetMapping("/overview")
    @Operation(summary = "Get platform-wide overview metrics")
    public ResponseEntity<AdminOverviewDto> getOverview() {
        return ResponseEntity.ok(dashboardService.getAdminOverview());
    }

    @GetMapping("/users")
    @Operation(summary = "List and filter all platform users")
    public ResponseEntity<PageResponse<UserDto>> listUsers(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) PlatformRole role,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        int safeSize = Math.min(Math.max(size, 1), 100);
        PageRequest pageable = PageRequest.of(Math.max(page, 0), safeSize, Sort.by("createdAt").descending());
        return ResponseEntity.ok(userService.searchUsers(search, role, pageable));
    }

    @PutMapping("/users/{userId}")
    @Operation(summary = "Update a user's platform role and active status")
    public ResponseEntity<UserDto> updateUser(
            @PathVariable Long userId,
            @Valid @RequestBody AdminUpdateUserRequest request) {
        return ResponseEntity.ok(userService.adminUpdateUser(userId, request, SecurityUtils.getCurrentUser()));
    }
}
