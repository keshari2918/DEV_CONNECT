package com.devconnect;

import com.devconnect.domain.entity.User;
import com.devconnect.domain.enums.AuthProvider;
import com.devconnect.domain.enums.PlatformRole;
import com.devconnect.repository.UserRepository;
import com.devconnect.security.OAuth2AuthenticationSuccessHandler;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.core.user.DefaultOAuth2User;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class AuthAndSecurityIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private OAuth2AuthenticationSuccessHandler oAuth2SuccessHandler;

    @BeforeEach
    void setUp() {
        userRepository.deleteAll();
    }

    @Test
    void noDemoUsersAreSeededAutomatically() {
        assertThat(userRepository.count()).isZero();
    }

    @Test
    void registerLoginAndProfileFlowWithEmailNormalization() throws Exception {
        String registerBody = """
                {
                  "name": "  Alice Developer  ",
                  "email": "  Alice.Dev+tag@gmail.com  ",
                  "password": "Password123!",
                  "role": "DEVELOPER"
                }
                """;

        MvcResult regResult = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(registerBody))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.token").isNotEmpty())
                .andExpect(jsonPath("$.user.name").value("Alice Developer"))
                .andExpect(jsonPath("$.user.email").value("alice.dev+tag@gmail.com"))
                .andExpect(jsonPath("$.user.platformRole").value("DEVELOPER"))
                .andExpect(jsonPath("$.user.authProvider").value("LOCAL"))
                .andExpect(jsonPath("$.user.passwordHash").doesNotExist())
                .andReturn();

        JsonNode regJson = objectMapper.readTree(regResult.getResponse().getContentAsString());
        String token = regJson.get("token").asText();

        // Duplicate email (case-insensitive) must be rejected with 409 Conflict
        String duplicateBody = """
                {
                  "name": "Another Alice",
                  "email": "ALICE.DEV+TAG@GMAIL.COM",
                  "password": "Password123!"
                }
                """;
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(duplicateBody))
                .andExpect(status().isConflict());

        // Protected endpoints require JWT
        mockMvc.perform(get("/api/users/me")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/dashboard")).andExpect(status().isUnauthorized());

        // Valid JWT accesses /api/users/me and /api/dashboard
        mockMvc.perform(get("/api/users/me")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Alice Developer"));

        mockMvc.perform(get("/api/dashboard")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.accessibleProjectCount").value(0));

        // Login with valid credentials works
        String loginBody = """
                {
                  "email": "  alice.dev+tag@gmail.com ",
                  "password": "Password123!"
                }
                """;
        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(loginBody))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").isNotEmpty());

        // Invalid password rejected
        String badLogin = """
                {
                  "email": "alice.dev+tag@gmail.com",
                  "password": "WrongPassword!"
                }
                """;
        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(badLogin))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void invalidEmailIsRejectedWithClearValidationError() throws Exception {
        String invalidEmailBody = """
                {
                  "name": "Bob Builder",
                  "email": "invalid-email-without-domain",
                  "password": "Password123!"
                }
                """;

        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(invalidEmailBody))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.email").value("Please enter a valid email address"));

        String missingTldBody = """
                {
                  "name": "Bob Builder",
                  "email": "bob@localhost",
                  "password": "Password123!"
                }
                """;
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(missingTldBody))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.email").isNotEmpty());
    }

    @Test
    void googleOAuthCreatesNewUserAndLinksExistingLocalUserSafely() throws Exception {
        // 1. First-time Google user
        OAuth2User newGoogleUser = new DefaultOAuth2User(
                List.of(),
                Map.of(
                        "sub", "google-sub-12345",
                        "email", "new.google@outlook.com",
                        "email_verified", true,
                        "name", "Google Newcomer"
                ),
                "sub"
        );
        MockHttpServletResponse res1 = new MockHttpServletResponse();
        oAuth2SuccessHandler.onAuthenticationSuccess(
                new MockHttpServletRequest(),
                res1,
                new UsernamePasswordAuthenticationToken(newGoogleUser, null, List.of())
        );

        assertThat(res1.getRedirectedUrl()).startsWith("http://localhost:5173/oauth2/callback#token=");
        String jwt1 = res1.getRedirectedUrl().split("#token=")[1];

        mockMvc.perform(get("/api/users/me")
                        .header("Authorization", "Bearer " + jwt1))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value("new.google@outlook.com"))
                .andExpect(jsonPath("$.authProvider").value("GOOGLE"));

        // Google-only user attempting password login receives clear guidance
        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"new.google@outlook.com\",\"password\":\"SomePass123!\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("This account uses Google Sign-In. Please continue with Google."));

        // 2. Existing LOCAL user signs in with Google -> preserves password and links googleId
        User existingLocal = new User();
        existingLocal.setName("Local Engineer");
        existingLocal.setEmail("local.eng@gmail.com");
        existingLocal.setPasswordHash(passwordEncoder.encode("LocalPass123!"));
        existingLocal.setPlatformRole(PlatformRole.TEAM_LEADER);
        existingLocal.setAuthProvider(AuthProvider.LOCAL);
        userRepository.save(existingLocal);

        OAuth2User matchingGoogle = new DefaultOAuth2User(
                List.of(),
                Map.of(
                        "sub", "google-sub-99999",
                        "email", "local.eng@gmail.com",
                        "email_verified", true,
                        "name", "Local Engineer"
                ),
                "sub"
        );
        MockHttpServletResponse res2 = new MockHttpServletResponse();
        oAuth2SuccessHandler.onAuthenticationSuccess(
                new MockHttpServletRequest(),
                res2,
                new UsernamePasswordAuthenticationToken(matchingGoogle, null, List.of())
        );
        assertThat(res2.getRedirectedUrl()).startsWith("http://localhost:5173/oauth2/callback#token=");

        User linked = userRepository.findByEmailIgnoreCase("local.eng@gmail.com").orElseThrow();
        assertThat(linked.getGoogleId()).isEqualTo("google-sub-99999");
        assertThat(linked.getPlatformRole()).isEqualTo(PlatformRole.TEAM_LEADER);
        assertThat(linked.getPasswordHash()).isNotBlank();

        // Existing password login still works after linking Google
        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"local.eng@gmail.com\",\"password\":\"LocalPass123!\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").isNotEmpty());
    }

    @Test
    void providersEndpointReportsGoogleDisabledWhenNotConfigured() throws Exception {
        mockMvc.perform(get("/api/auth/providers"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.googleEnabled").value(false));
    }

    @Test
    void selfRegistrationAsAdminIsBlocked() throws Exception {
        String adminRegister = """
                {
                  "name": "Malicious Admin",
                  "email": "evil@example.com",
                  "password": "Password123!",
                  "role": "ADMIN"
                }
                """;

        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(adminRegister))
                .andExpect(status().isForbidden());

        assertThat(userRepository.existsByEmailIgnoreCase("evil@example.com")).isFalse();
    }

    @Test
    void adminEndpointsEnforceAdminRole() throws Exception {
        User dev = new User();
        dev.setName("Dev User");
        dev.setEmail("dev@example.com");
        dev.setPasswordHash(passwordEncoder.encode("Password123!"));
        dev.setPlatformRole(PlatformRole.DEVELOPER);
        userRepository.save(dev);

        User admin = new User();
        admin.setName("Admin User");
        admin.setEmail("admin@example.com");
        admin.setPasswordHash(passwordEncoder.encode("Password123!"));
        admin.setPlatformRole(PlatformRole.ADMIN);
        userRepository.save(admin);

        String devToken = loginAndGetToken("dev@example.com", "Password123!");
        String adminToken = loginAndGetToken("admin@example.com", "Password123!");

        mockMvc.perform(get("/api/admin/overview")
                        .header("Authorization", "Bearer " + devToken))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/admin/overview")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalUsers").value(2));
    }

    private String loginAndGetToken(String email, String password) throws Exception {
        String payload = String.format("{\"email\":\"%s\",\"password\":\"%s\"}", email, password);
        MvcResult result = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payload))
                .andExpect(status().isOk())
                .andReturn();
        return objectMapper.readTree(result.getResponse().getContentAsString()).get("token").asText();
    }
}
