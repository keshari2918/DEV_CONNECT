package com.devconnect.service;

import com.devconnect.domain.entity.User;
import com.devconnect.domain.enums.PlatformRole;
import com.devconnect.dto.auth.AuthResponse;
import com.devconnect.dto.auth.LoginRequest;
import com.devconnect.dto.auth.RegisterRequest;
import com.devconnect.dto.auth.UserDto;
import com.devconnect.exception.ConflictException;
import com.devconnect.exception.ForbiddenException;
import com.devconnect.repository.UserRepository;
import com.devconnect.security.JwtService;
import com.devconnect.security.UserPrincipal;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuthenticationManager authenticationManager;
    private final JwtService jwtService;

    public AuthService(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            AuthenticationManager authenticationManager,
            JwtService jwtService) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.authenticationManager = authenticationManager;
        this.jwtService = jwtService;
    }

    @Transactional
    public AuthResponse register(RegisterRequest request) {
        String normalizedEmail = request.email().trim().toLowerCase();
        if (userRepository.existsByEmailIgnoreCase(normalizedEmail)) {
            throw new ConflictException("An account with this email already exists");
        }

        PlatformRole role = request.role() != null ? request.role() : PlatformRole.DEVELOPER;
        if (role == PlatformRole.ADMIN) {
            throw new ForbiddenException("Self-registration as ADMIN is not permitted");
        }

        User user = new User();
        user.setName(request.name().trim());
        user.setEmail(normalizedEmail);
        user.setPasswordHash(passwordEncoder.encode(request.password()));
        user.setPlatformRole(role);
        user.setActive(true);

        User saved = userRepository.save(user);
        UserPrincipal principal = new UserPrincipal(saved);
        String token = jwtService.generateToken(principal);
        return new AuthResponse(token, UserDto.from(saved));
    }

    public AuthResponse login(LoginRequest request) {
        String normalizedEmail = request.email().trim().toLowerCase();
        Authentication authentication = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(normalizedEmail, request.password())
        );

        UserPrincipal principal = (UserPrincipal) authentication.getPrincipal();
        User user = userRepository.findById(principal.getId())
                .orElseThrow();
        String token = jwtService.generateToken(principal);
        return new AuthResponse(token, UserDto.from(user));
    }
}
