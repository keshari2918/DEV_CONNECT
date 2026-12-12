package com.devconnect.controller;

import com.devconnect.dto.auth.AuthResponse;
import com.devconnect.dto.auth.LoginRequest;
import com.devconnect.dto.auth.RegisterRequest;
import com.devconnect.service.AuthService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.oauth2.client.registration.ClientRegistrationRepository;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@Tag(name = "Authentication", description = "User registration, JWT authentication, and OAuth2 providers")
public class AuthController {

    private final AuthService authService;
    private final ObjectProvider<ClientRegistrationRepository> clientRegistrationRepositoryProvider;

    public AuthController(
            AuthService authService,
            ObjectProvider<ClientRegistrationRepository> clientRegistrationRepositoryProvider) {
        this.authService = authService;
        this.clientRegistrationRepositoryProvider = clientRegistrationRepositoryProvider;
    }

    @PostMapping("/api/auth/register")
    @Operation(summary = "Register a new user")
    public ResponseEntity<AuthResponse> register(@Valid @RequestBody RegisterRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(authService.register(request));
    }

    @PostMapping("/api/auth/login")
    @Operation(summary = "Authenticate a user and obtain a JWT token")
    public ResponseEntity<AuthResponse> login(@Valid @RequestBody LoginRequest request) {
        return ResponseEntity.ok(authService.login(request));
    }

    @GetMapping("/api/auth/providers")
    @Operation(summary = "Check enabled external authentication providers")
    public ResponseEntity<Map<String, Boolean>> providers() {
        ClientRegistrationRepository repo = clientRegistrationRepositoryProvider.getIfAvailable();
        boolean googleEnabled = repo != null && repo.findByRegistrationId("google") != null;
        return ResponseEntity.ok(Map.of("googleEnabled", googleEnabled));
    }

    @GetMapping("/api/health")
    @Operation(summary = "Health check endpoint")
    public ResponseEntity<Map<String, String>> health() {
        return ResponseEntity.ok(Map.of("status", "UP", "service", "devconnect-backend"));
    }
}
