package com.devconnect.dto.auth;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;

public record LoginRequest(
        @NotBlank(message = "Email address is required")
        @Email(
                regexp = "^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}$",
                message = "Please enter a valid email address"
        )
        String email,

        @NotBlank(message = "Password is required")
        String password
) {
    public LoginRequest {
        email = email != null ? email.trim().toLowerCase() : null;
    }
}
