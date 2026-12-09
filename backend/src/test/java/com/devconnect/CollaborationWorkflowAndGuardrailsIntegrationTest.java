package com.devconnect;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@DirtiesContext(classMode = DirtiesContext.ClassMode.AFTER_EACH_TEST_METHOD)
class CollaborationWorkflowAndGuardrailsIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    void fullWorkflowAndBusinessGuardrails() throws Exception {
        AuthUser leader = register("Leader User", "leader@test.com", "TEAM_LEADER");
        AuthUser dev = register("Developer User", "dev@test.com", "DEVELOPER");
        AuthUser reviewer = register("Reviewer User", "reviewer@test.com", "REVIEWER");
        AuthUser outsider = register("Outsider User", "outsider@test.com", "DEVELOPER");

        // 1. Developer cannot create a project
        mockMvc.perform(post("/api/projects")
                        .header("Authorization", "Bearer " + dev.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Unauthorized Project\",\"description\":\"Should fail\"}"))
                .andExpect(status().isForbidden());

        // 2. Team leader creates a project (default allowSelfApproval=false)
        MvcResult projectRes = mockMvc.perform(post("/api/projects")
                        .header("Authorization", "Bearer " + leader.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Payments Service\",\"description\":\"Core billing API\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.allowSelfApproval").value(false))
                .andReturn();
        long projectId = objectMapper.readTree(projectRes.getResponse().getContentAsString()).get("id").asLong();

        // 3. Outsider cannot view private project
        mockMvc.perform(get("/api/projects/" + projectId)
                        .header("Authorization", "Bearer " + outsider.token()))
                .andExpect(status().isForbidden());

        // 4. Leader adds developer and reviewer
        mockMvc.perform(post("/api/projects/" + projectId + "/members")
                        .header("Authorization", "Bearer " + leader.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"userId\":" + dev.id() + ",\"projectRole\":\"DEVELOPER\"}"))
                .andExpect(status().isCreated());

        mockMvc.perform(post("/api/projects/" + projectId + "/members")
                        .header("Authorization", "Bearer " + leader.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"userId\":" + reviewer.id() + ",\"projectRole\":\"REVIEWER\"}"))
                .andExpect(status().isCreated());

        // 5. Creating a task assigned to a non-member fails with 400
        mockMvc.perform(post("/api/projects/" + projectId + "/tasks")
                        .header("Authorization", "Bearer " + leader.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"Bad Task\",\"priority\":\"HIGH\",\"assigneeId\":" + outsider.id() + "}"))
                .andExpect(status().isBadRequest());

        // 6. Leader creates a valid task assigned to dev and reviewer
        MvcResult taskRes = mockMvc.perform(post("/api/projects/" + projectId + "/tasks")
                        .header("Authorization", "Bearer " + leader.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "title": "Implement idempotency keys",
                                  "description": "Ensure payment retries are safe",
                                  "priority": "HIGH",
                                  "assigneeId": %d,
                                  "reviewerId": %d
                                }
                                """.formatted(dev.id(), reviewer.id())))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("TODO"))
                .andReturn();
        long taskId = objectMapper.readTree(taskRes.getResponse().getContentAsString()).get("id").asLong();

        // 7. Assigned developer updates task status to IN_PROGRESS
        mockMvc.perform(patch("/api/tasks/" + taskId + "/status")
                        .header("Authorization", "Bearer " + dev.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"IN_PROGRESS\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("IN_PROGRESS"));

        // 8. Invalid PR URL is rejected
        mockMvc.perform(post("/api/tasks/" + taskId + "/submissions")
                        .header("Authorization", "Bearer " + dev.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "submissionType": "GITHUB_URL",
                                  "pullRequestUrl": "http://evil.example.com/hack",
                                  "description": "Invalid URL test"
                                }
                                """))
                .andExpect(status().isBadRequest());

        // 9. Developer submits valid GitHub PR URL (v1)
        MvcResult sub1Res = mockMvc.perform(post("/api/tasks/" + taskId + "/submissions")
                        .header("Authorization", "Bearer " + dev.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "submissionType": "GITHUB_URL",
                                  "repositoryUrl": "https://github.com/acme/payments",
                                  "pullRequestUrl": "https://github.com/acme/payments/pull/42",
                                  "description": "Initial idempotency implementation"
                                }
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.versionNumber").value(1))
                .andExpect(jsonPath("$.status").value("PENDING"))
                .andReturn();
        long sub1Id = objectMapper.readTree(sub1Res.getResponse().getContentAsString()).get("id").asLong();

        // Task status transitioned to IN_REVIEW
        mockMvc.perform(get("/api/tasks/" + taskId)
                        .header("Authorization", "Bearer " + dev.token()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("IN_REVIEW"));

        // 10. Developer cannot approve or review
        mockMvc.perform(post("/api/submissions/" + sub1Id + "/reviews")
                        .header("Authorization", "Bearer " + dev.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"decision\":\"APPROVED\",\"summary\":\"Self approve attempt\"}"))
                .andExpect(status().isForbidden());

        // 11. Reviewer requests changes with an initial comment
        MvcResult rev1Res = mockMvc.perform(post("/api/submissions/" + sub1Id + "/reviews")
                        .header("Authorization", "Bearer " + reviewer.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "decision": "CHANGES_REQUESTED",
                                  "summary": "Missing unit test for duplicate key",
                                  "initialComment": "Please add a concurrency test."
                                }
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.decision").value("CHANGES_REQUESTED"))
                .andExpect(jsonPath("$.comments", hasSize(1)))
                .andReturn();
        long rev1Id = objectMapper.readTree(rev1Res.getResponse().getContentAsString()).get("id").asLong();

        // Developer can reply to review feedback
        mockMvc.perform(post("/api/reviews/" + rev1Id + "/comments")
                        .header("Authorization", "Bearer " + dev.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"commentText\":\"Added concurrency test in v2.\"}"))
                .andExpect(status().isCreated());

        // 12. Developer resubmits as CODE_SNIPPET (v2)
        MvcResult sub2Res = mockMvc.perform(post("/api/tasks/" + taskId + "/submissions")
                        .header("Authorization", "Bearer " + dev.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "submissionType": "CODE_SNIPPET",
                                  "codeContent": "public boolean checkKey(String key) { return store.putIfAbsent(key, true) == null; }",
                                  "description": "Updated with thread-safe check"
                                }
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.versionNumber").value(2))
                .andReturn();
        long sub2Id = objectMapper.readTree(sub2Res.getResponse().getContentAsString()).get("id").asLong();

        // History preserves both v1 and v2
        mockMvc.perform(get("/api/tasks/" + taskId + "/submissions")
                        .header("Authorization", "Bearer " + dev.token()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items", hasSize(2)));

        // 13. Reviewer approves v2 -> task transitions to COMPLETED
        mockMvc.perform(post("/api/submissions/" + sub2Id + "/reviews")
                        .header("Authorization", "Bearer " + reviewer.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"decision\":\"APPROVED\",\"summary\":\"Looks great!\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.decision").value("APPROVED"));

        mockMvc.perform(get("/api/tasks/" + taskId)
                        .header("Authorization", "Bearer " + leader.token()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("COMPLETED"));

        // 14. Leader self-approval guardrail check
        MvcResult leaderTaskRes = mockMvc.perform(post("/api/projects/" + projectId + "/tasks")
                        .header("Authorization", "Bearer " + leader.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"Leader Task\",\"priority\":\"LOW\",\"assigneeId\":" + leader.id() + "}"))
                .andExpect(status().isCreated())
                .andReturn();
        long leaderTaskId = objectMapper.readTree(leaderTaskRes.getResponse().getContentAsString()).get("id").asLong();

        MvcResult leaderSubRes = mockMvc.perform(post("/api/tasks/" + leaderTaskId + "/submissions")
                        .header("Authorization", "Bearer " + leader.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"submissionType\":\"CODE_SNIPPET\",\"codeContent\":\"int x = 1;\"}"))
                .andExpect(status().isCreated())
                .andReturn();
        long leaderSubId = objectMapper.readTree(leaderSubRes.getResponse().getContentAsString()).get("id").asLong();

        mockMvc.perform(post("/api/submissions/" + leaderSubId + "/reviews")
                        .header("Authorization", "Bearer " + leader.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"decision\":\"APPROVED\",\"summary\":\"Trying to self approve\"}"))
                .andExpect(status().isForbidden());

        // 15. Notifications delivered to developer and can be marked read
        mockMvc.perform(get("/api/notifications")
                        .header("Authorization", "Bearer " + dev.token()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.unreadCount").isNumber());

        mockMvc.perform(patch("/api/notifications/read-all")
                        .header("Authorization", "Bearer " + dev.token()))
                .andExpect(status().isOk());
    }

    private AuthUser register(String name, String email, String role) throws Exception {
        String body = """
                {
                  "name": "%s",
                  "email": "%s",
                  "password": "Password123!",
                  "role": "%s"
                }
                """.formatted(name, email, role);
        MvcResult result = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isCreated())
                .andReturn();
        JsonNode json = objectMapper.readTree(result.getResponse().getContentAsString());
        return new AuthUser(json.get("user").get("id").asLong(), json.get("token").asText());
    }

    private record AuthUser(long id, String token) {
    }
}
