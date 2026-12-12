package com.devconnect.security;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.web.authentication.AuthenticationFailureHandler;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;

@Component
public class OAuth2AuthenticationFailureHandler implements AuthenticationFailureHandler {

    private static final Logger log = LoggerFactory.getLogger(OAuth2AuthenticationFailureHandler.class);

    private final CookieOAuth2AuthorizationRequestRepository authRequestRepository;
    private final String frontendUrl;

    public OAuth2AuthenticationFailureHandler(
            CookieOAuth2AuthorizationRequestRepository authRequestRepository,
            @Value("${app.frontend.url:http://localhost:5173}") String frontendUrl) {
        this.authRequestRepository = authRequestRepository;
        this.frontendUrl = frontendUrl.replaceAll("/+$", "");
    }

    @Override
    public void onAuthenticationFailure(
            HttpServletRequest request,
            HttpServletResponse response,
            AuthenticationException exception) throws IOException {
        authRequestRepository.deleteCookie(request, response);
        log.warn("Google OAuth2 authentication failure: {}", exception.getMessage());
        String encoded = URLEncoder.encode("Google sign-in was cancelled or failed. Please try again.", StandardCharsets.UTF_8);
        response.sendRedirect(frontendUrl + "/login?oauthError=" + encoded);
    }
}
