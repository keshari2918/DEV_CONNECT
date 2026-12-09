package com.devconnect.service;

import com.devconnect.domain.entity.User;
import com.devconnect.domain.enums.PlatformRole;
import com.devconnect.dto.PageResponse;
import com.devconnect.dto.auth.AdminUpdateUserRequest;
import com.devconnect.dto.auth.UpdateProfileRequest;
import com.devconnect.dto.auth.UserDto;
import com.devconnect.exception.BadRequestException;
import com.devconnect.exception.ResourceNotFoundException;
import com.devconnect.repository.UserRepository;
import com.devconnect.security.UserPrincipal;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class UserService {

    private final UserRepository userRepository;

    public UserService(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    @Transactional(readOnly = true)
    public User requireUser(Long userId) {
        return userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
    }

    @Transactional(readOnly = true)
    public UserDto getCurrentUserProfile(UserPrincipal currentUser) {
        return UserDto.from(requireUser(currentUser.getId()));
    }

    @Transactional
    public UserDto updateCurrentUserProfile(UserPrincipal currentUser, UpdateProfileRequest request) {
        User user = requireUser(currentUser.getId());
        user.setName(request.name().trim());
        return UserDto.from(userRepository.save(user));
    }

    @Transactional(readOnly = true)
    public PageResponse<UserDto> searchUsers(String search, PlatformRole role, Pageable pageable) {
        String cleanSearch = (search == null || search.isBlank()) ? null : search.trim();
        Page<User> users = userRepository.searchUsers(cleanSearch, role, pageable);
        return PageResponse.from(users, UserDto::from);
    }

    @Transactional
    public UserDto adminUpdateUser(Long targetUserId, AdminUpdateUserRequest request, UserPrincipal admin) {
        User target = requireUser(targetUserId);
        if (target.getId().equals(admin.getId())) {
            if (!Boolean.TRUE.equals(request.active())) {
                throw new BadRequestException("Administrators cannot deactivate their own account");
            }
            if (request.platformRole() != PlatformRole.ADMIN) {
                throw new BadRequestException("Administrators cannot remove their own ADMIN role");
            }
        }
        target.setPlatformRole(request.platformRole());
        target.setActive(request.active());
        return UserDto.from(userRepository.save(target));
    }
}
