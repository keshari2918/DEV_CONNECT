package com.devconnect.security;

import com.devconnect.dto.auth.AuthResponse;
import com.devconnect.exception.ForbiddenException;
import com.devconnect.service.AuthService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.core.Authentication;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.security.web.authentication.AuthenticationSuccessHandler;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;

@Component
public class OAuth2AuthenticationSuccessHandler implements AuthenticationSuccessHandler {

    private static final Logger log = LoggerFactory.getLogger(OAuth2AuthenticationSuccessHandler.class);

    private final ObjectProvider<AuthService> authServiceProvider;
    private final CookieOAuth2AuthorizationRequestRepository authRequestRepository;
    private final String frontendUrl;

    public OAuth2AuthenticationSuccessHandler(
            ObjectProvider<AuthService> authServiceProvider,
            CookieOAuth2AuthorizationRequestRepository authRequestRepository,
            @Value("${app.frontend.url:http://localhost:5173}") String frontendUrl) {
        this.authServiceProvider = authServiceProvider;
        this.authRequestRepository = authRequestRepository;
        this.frontendUrl = frontendUrl.replaceAll("/+$", "");
    }

    @Override
    public void onAuthenticationSuccess(
            HttpServletRequest request,
            HttpServletResponse response,
            Authentication authentication) throws IOException {
        authRequestRepository.deleteCookie(request, response);

        if (!(authentication.getPrincipal() instanceof OAuth2User oauth2User)) {
            redirectWithError(response, "Unable to read Google profile");
            return;
        }

        Object emailVerifiedAttr = oauth2User.getAttribute("email_verified");
        boolean emailVerified = Boolean.TRUE.equals(emailVerifiedAttr)
                || "true".equalsIgnoreCase(String.valueOf(emailVerifiedAttr));
        if (!emailVerified) {
            redirectWithError(response, "Your Google account email is not verified");
            return;
        }

        String googleId = oauth2User.getAttribute("sub");
        String email = oauth2User.getAttribute("email");
        String name = oauth2User.getAttribute("name");

        try {
            AuthResponse authResponse = authServiceProvider.getObject().authenticateWithGoogle(googleId, email, name);
            String encodedToken = URLEncoder.encode(authResponse.token(), StandardCharsets.UTF_8);
            response.sendRedirect(frontendUrl + "/oauth2/callback#token=" + encodedToken);
        } catch (ForbiddenException ex) {
            redirectWithError(response, ex.getMessage());
        } catch (RuntimeException ex) {
            log.warn("Google OAuth2 login failed: {}", ex.getMessage());
            redirectWithError(response, "Google authentication failed. Please try again.");
        }
    }

    private void redirectWithError(HttpServletResponse response, String message) throws IOException {
        String encoded = URLEncoder.encode(message, StandardCharsets.UTF_8);
        response.sendRedirect(frontendUrl + "/login?oauthError=" + encoded);
    }
}
