package com.devconnect;

import com.devconnect.domain.entity.User;
import com.devconnect.domain.enums.PlatformRole;
import com.devconnect.repository.UserRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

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

    @BeforeEach
    void setUp() {
        userRepository.deleteAll();
    }

    @Test
    void registerLoginAndProfileFlow() throws Exception {
        String registerBody = """
                {
                  "name": "Alice Developer",
                  "email": "alice@example.com",
                  "password": "Password123!",
                  "role": "DEVELOPER"
                }
                """;

        MvcResult regResult = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(registerBody))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.token").isNotEmpty())
                .andExpect(jsonPath("$.user.email").value("alice@example.com"))
                .andExpect(jsonPath("$.user.platformRole").value("DEVELOPER"))
                .andExpect(jsonPath("$.user.passwordHash").doesNotExist())
                .andReturn();

        JsonNode regJson = objectMapper.readTree(regResult.getResponse().getContentAsString());
        String token = regJson.get("token").asText();

        // Duplicate email must be rejected with 409 Conflict
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(registerBody))
                .andExpect(status().isConflict());

        // Protected endpoint requires JWT
        mockMvc.perform(get("/api/users/me"))
                .andExpect(status().isUnauthorized());

        // Valid JWT accesses /api/users/me
        mockMvc.perform(get("/api/users/me")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Alice Developer"));

        // Login with valid credentials works
        String loginBody = """
                {
                  "email": "alice@example.com",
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
                  "email": "alice@example.com",
                  "password": "WrongPassword!"
                }
                """;
        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(badLogin))
                .andExpect(status().isUnauthorized());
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
