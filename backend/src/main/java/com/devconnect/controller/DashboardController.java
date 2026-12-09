package com.devconnect.controller;

import com.devconnect.dto.dashboard.UserDashboardDto;
import com.devconnect.security.SecurityUtils;
import com.devconnect.service.DashboardService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/dashboard")
@Tag(name = "Dashboard", description = "Personal developer, reviewer, and team leader dashboard")
public class DashboardController {

    private final DashboardService dashboardService;

    public DashboardController(DashboardService dashboardService) {
        this.dashboardService = dashboardService;
    }

    @GetMapping
    @Operation(summary = "Get current user's dashboard overview")
    public ResponseEntity<UserDashboardDto> getDashboard() {
        return ResponseEntity.ok(dashboardService.getUserDashboard(SecurityUtils.getCurrentUser()));
    }
}
