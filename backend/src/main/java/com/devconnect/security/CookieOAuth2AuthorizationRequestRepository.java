package com.devconnect.security;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseCookie;
import org.springframework.security.oauth2.client.web.AuthorizationRequestRepository;
import org.springframework.security.oauth2.core.endpoint.OAuth2AuthorizationRequest;
import org.springframework.stereotype.Component;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.Base64;
import java.util.HashMap;
import java.util.Map;
import java.util.Set;

/**
 * Stateless HMAC-signed cookie repository for OAuth2 authorization requests so
 * SessionCreationPolicy.STATELESS remains intact across Render deployments.
 */
@Component
public class CookieOAuth2AuthorizationRequestRepository
        implements AuthorizationRequestRepository<OAuth2AuthorizationRequest> {

    private static final String COOKIE_NAME = "devconnect_oauth2_req";
    private static final int COOKIE_MAX_AGE_SECONDS = 180;

    private final ObjectMapper objectMapper;
    private final byte[] hmacKey;

    public CookieOAuth2AuthorizationRequestRepository(
            ObjectMapper objectMapper,
            @Value("${app.jwt.secret}") String secret) {
        this.objectMapper = objectMapper;
        this.hmacKey = secret.getBytes(StandardCharsets.UTF_8);
    }

    @Override
    public OAuth2AuthorizationRequest loadAuthorizationRequest(HttpServletRequest request) {
        Cookie cookie = getCookie(request, COOKIE_NAME);
        if (cookie == null || cookie.getValue() == null || cookie.getValue().isBlank()) {
            return null;
        }
        return deserialize(cookie.getValue());
    }

    @Override
    public void saveAuthorizationRequest(
            OAuth2AuthorizationRequest authorizationRequest,
            HttpServletRequest request,
            HttpServletResponse response) {
        if (authorizationRequest == null) {
            deleteCookie(request, response);
            return;
        }
        String value = serialize(authorizationRequest);
        ResponseCookie cookie = ResponseCookie.from(COOKIE_NAME, value)
                .path("/")
                .httpOnly(true)
                .secure(request.isSecure())
                .sameSite("Lax")
                .maxAge(COOKIE_MAX_AGE_SECONDS)
                .build();
        response.addHeader(HttpHeaders.SET_COOKIE, cookie.toString());
    }

    @Override
    public OAuth2AuthorizationRequest removeAuthorizationRequest(
            HttpServletRequest request,
            HttpServletResponse response) {
        OAuth2AuthorizationRequest loaded = loadAuthorizationRequest(request);
        deleteCookie(request, response);
        return loaded;
    }

    public void deleteCookie(HttpServletRequest request, HttpServletResponse response) {
        ResponseCookie cookie = ResponseCookie.from(COOKIE_NAME, "")
                .path("/")
                .httpOnly(true)
                .secure(request.isSecure())
                .sameSite("Lax")
                .maxAge(0)
                .build();
        response.addHeader(HttpHeaders.SET_COOKIE, cookie.toString());
    }

    private Cookie getCookie(HttpServletRequest request, String name) {
        Cookie[] cookies = request.getCookies();
        if (cookies == null) {
            return null;
        }
        for (Cookie c : cookies) {
            if (name.equals(c.getName())) {
                return c;
            }
        }
        return null;
    }

    private String serialize(OAuth2AuthorizationRequest req) {
        try {
            Map<String, Object> payload = new HashMap<>();
            payload.put("authorizationUri", req.getAuthorizationUri());
            payload.put("clientId", req.getClientId());
            payload.put("redirectUri", req.getRedirectUri());
            payload.put("scopes", req.getScopes());
            payload.put("state", req.getState());
            payload.put("additionalParameters", req.getAdditionalParameters());
            payload.put("attributes", req.getAttributes());
            payload.put("authorizationRequestUri", req.getAuthorizationRequestUri());

            byte[] json = objectMapper.writeValueAsBytes(payload);
            String encodedPayload = Base64.getUrlEncoder().withoutPadding().encodeToString(json);
            String signature = sign(encodedPayload);
            return encodedPayload + "." + signature;
        } catch (Exception ex) {
            throw new IllegalStateException("Failed to serialize OAuth2 authorization request", ex);
        }
    }

    @SuppressWarnings("unchecked")
    private OAuth2AuthorizationRequest deserialize(String value) {
        try {
            int dot = value.indexOf('.');
            if (dot <= 0) {
                return null;
            }
            String encodedPayload = value.substring(0, dot);
            String providedSig = value.substring(dot + 1);
            String expectedSig = sign(encodedPayload);
            if (!MessageDigest.isEqual(
                    providedSig.getBytes(StandardCharsets.UTF_8),
                    expectedSig.getBytes(StandardCharsets.UTF_8))) {
                return null;
            }

            byte[] json = Base64.getUrlDecoder().decode(encodedPayload);
            Map<String, Object> map = objectMapper.readValue(json, new TypeReference<>() {});
            Set<String> scopes = map.get("scopes") instanceof Iterable<?> it
                    ? toStringSet(it)
                    : Set.of();
            Map<String, Object> additionalParams = map.get("additionalParameters") instanceof Map<?, ?> m
                    ? (Map<String, Object>) m
                    : Map.of();
            Map<String, Object> attributes = map.get("attributes") instanceof Map<?, ?> m
                    ? (Map<String, Object>) m
                    : Map.of();

            return OAuth2AuthorizationRequest.authorizationCode()
                    .authorizationUri((String) map.get("authorizationUri"))
                    .clientId((String) map.get("clientId"))
                    .redirectUri((String) map.get("redirectUri"))
                    .scopes(scopes)
                    .state((String) map.get("state"))
                    .additionalParameters(additionalParams)
                    .attributes(attributes)
                    .authorizationRequestUri((String) map.get("authorizationRequestUri"))
                    .build();
        } catch (Exception ex) {
            return null;
        }
    }

    private Set<String> toStringSet(Iterable<?> items) {
        java.util.LinkedHashSet<String> set = new java.util.LinkedHashSet<>();
        for (Object item : items) {
            if (item != null) {
                set.add(String.valueOf(item));
            }
        }
        return set;
    }

    private String sign(String data) throws Exception {
        Mac mac = Mac.getInstance("HmacSHA256");
        mac.init(new SecretKeySpec(hmacKey, "HmacSHA256"));
        byte[] sig = mac.doFinal(data.getBytes(StandardCharsets.UTF_8));
        return Base64.getUrlEncoder().withoutPadding().encodeToString(sig);
    }
}
