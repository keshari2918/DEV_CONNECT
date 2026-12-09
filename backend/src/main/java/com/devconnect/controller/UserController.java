package com.devconnect.controller;

import com.devconnect.domain.enums.PlatformRole;
import com.devconnect.dto.PageResponse;
import com.devconnect.dto.auth.UpdateProfileRequest;
import com.devconnect.dto.auth.UserDto;
import com.devconnect.security.SecurityUtils;
import com.devconnect.service.UserService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/users")
@Tag(name = "Users", description = "Current user profile and member directory lookup")
public class UserController {

    private final UserService userService;

    public UserController(UserService userService) {
        this.userService = userService;
    }

    @GetMapping("/me")
    @Operation(summary = "Get current authenticated user's profile")
    public ResponseEntity<UserDto> getMe() {
        return ResponseEntity.ok(userService.getCurrentUserProfile(SecurityUtils.getCurrentUser()));
    }

    @PutMapping("/me")
    @Operation(summary = "Update current authenticated user's profile")
    public ResponseEntity<UserDto> updateMe(@Valid @RequestBody UpdateProfileRequest request) {
        return ResponseEntity.ok(userService.updateCurrentUserProfile(SecurityUtils.getCurrentUser(), request));
    }

    @GetMapping
    @Operation(summary = "Search registered users for project membership")
    public ResponseEntity<PageResponse<UserDto>> listUsers(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) PlatformRole role,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        int safeSize = Math.min(Math.max(size, 1), 100);
        PageRequest pageable = PageRequest.of(Math.max(page, 0), safeSize, Sort.by("name").ascending());
        return ResponseEntity.ok(userService.searchUsers(search, role, pageable));
    }
}
