package com.beluga.beluga;

import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.MethodOrderer;
import org.junit.jupiter.api.Order;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.TestMethodOrder;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@TestMethodOrder(MethodOrderer.OrderAnnotation.class)
class BelugaApiIntegrationTests {

    @Autowired
    private WebApplicationContext context;

    @Autowired
    private ObjectMapper objectMapper;

    private MockMvc mockMvc;

    @BeforeEach
    void setup() {
        this.mockMvc = MockMvcBuilders.webAppContextSetup(context)
                .apply(springSecurity())
                .build();
    }

    @Test
    @Order(1)
    void publicHighlightsAndCatalogAreAccessibleWithoutAuth() throws Exception {
        mockMvc.perform(get("/api/v1/public/highlights"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.availableCourses").value(2))
                .andExpect(jsonPath("$.careerRoles").value(3));

        mockMvc.perform(get("/api/v1/courses"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items.length()").value(2));

        mockMvc.perform(get("/api/v1/roles"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(3));

        mockMvc.perform(get("/api/v1/auth/check-username?username=admin"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.available").value(false));

        mockMvc.perform(get("/api/v1/auth/check-username?username=fresh_user_99"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.available").value(true));
    }

    @Test
    @Order(2)
    void adminSelfRegistrationIsBlockedAndPendingProviderCannotLogin() throws Exception {
        mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "email": "rogue@beluga.local",
                                  "password": "Password@123",
                                  "role": "ADMIN",
                                  "fullName": "Rogue Admin"
                                }
                                """))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("ADMIN_REGISTRATION_FORBIDDEN"));

        mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "email": "hello@skillforge.org",
                                  "password": "Provider@123"
                                }
                                """))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("ACCOUNT_PENDING_REVIEW"));
    }

    @Test
    @Order(3)
    void studentProgressCompletionAndAdminRemedyFlowWorkEndToEnd() throws Exception {
        Cookie studentCookie = loginAndGetAccessCookie("amitendu.dev@beluga.local", "Student@123");
        Cookie adminCookie = loginAndGetAccessCookie("admin", "admin");

        // Student profile ID has S-<UUID> format
        mockMvc.perform(get("/api/v1/me/profile").cookie(studentCookie))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(org.hamcrest.Matchers.startsWith("S-")));

        // Student cannot access admin routes
        mockMvc.perform(get("/api/v1/admin/providers").cookie(studentCookie))
                .andExpect(status().isForbidden());

        // Student completes seeded enrollment
        MvcResult enrollmentsRes = mockMvc.perform(get("/api/v1/me/enrollments").cookie(studentCookie))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode enrollments = objectMapper.readTree(enrollmentsRes.getResponse().getContentAsString());
        String enrollmentId = enrollments.get(0).get("id").asString();
        String courseId = enrollments.get(0).get("courseId").asString();

        mockMvc.perform(patch("/api/v1/me/enrollments/" + enrollmentId + "/progress")
                        .cookie(studentCookie)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"progressPercent\": 100}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("COMPLETED"));

        // Certificate issued
        mockMvc.perform(get("/api/v1/me/certificates").cookie(studentCookie))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1));

        // Admin approves pending provider so it has an AVAILABLE replacement course
        MvcResult pendingRes = mockMvc.perform(get("/api/v1/admin/providers?status=PENDING_REVIEW").cookie(adminCookie))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode pendingList = objectMapper.readTree(pendingRes.getResponse().getContentAsString());
        assertThat(pendingList.size()).isGreaterThanOrEqualTo(1);
        String pendingProviderId = pendingList.get(0).get("profile").get("id").asString();

        mockMvc.perform(post("/api/v1/admin/providers/" + pendingProviderId + "/approve")
                        .cookie(adminCookie))
                .andExpect(status().isOk());

        Cookie newProviderCookie = loginAndGetAccessCookie("hello@skillforge.org", "Provider@123");
        MvcResult createdCourseRes = mockMvc.perform(post("/api/v1/courses")
                        .cookie(newProviderCookie)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "name": "Replacement Java Backend Track",
                                  "description": "Approved replacement course",
                                  "level": "Intermediate",
                                  "durationDays": 30,
                                  "skills": ["Java", "Spring Boot"]
                                }
                                """))
                .andExpect(status().isCreated())
                .andReturn();
        String replacementCourseId = objectMapper.readTree(createdCourseRes.getResponse().getContentAsString())
                .get("id").asString();

        // Admin kicks original provider
        MvcResult courseDetail = mockMvc.perform(get("/api/v1/courses/" + courseId)).andReturn();
        String originalProviderId = objectMapper.readTree(courseDetail.getResponse().getContentAsString())
                .get("providerId").asString();

        mockMvc.perform(post("/api/v1/admin/providers/" + originalProviderId + "/kick")
                        .cookie(adminCookie)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"reason\": \"Policy violation\"}"))
                .andExpect(status().isNoContent());

        // Student sees remedyEligible=true and claims free replacement + 95% coupon
        mockMvc.perform(get("/api/v1/me/enrollments").cookie(studentCookie))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].providerUntrusted").value(true))
                .andExpect(jsonPath("$[0].remedyEligible").value(true));

        mockMvc.perform(post("/api/v1/me/enrollments/" + enrollmentId + "/claim-alternative")
                        .cookie(studentCookie)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"replacementCourseId\": " + replacementCourseId + "}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.discountPercent").value(95));

        // Duplicate claim returns 409 Conflict
        mockMvc.perform(post("/api/v1/me/enrollments/" + enrollmentId + "/claim-alternative")
                        .cookie(studentCookie)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"replacementCourseId\": " + replacementCourseId + "}"))
                .andExpect(status().isConflict());
    }

    @Test
    @Order(4)
    void registerRefreshLogoutFeedbackAndFutureYearRuleWork() throws Exception {
        MvcResult regRes = mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "email": "newstudent@beluga.local",
                                  "username": "newstudent1",
                                  "password": "Password@123",
                                  "role": "STUDENT",
                                  "fullName": "New Student"
                                }
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.user.username").value("newstudent1"))
                .andReturn();

        Cookie accessCookie = regRes.getResponse().getCookie("access_token");
        Cookie refreshCookie = regRes.getResponse().getCookie("refresh_token");
        assertThat(accessCookie).isNotNull();
        assertThat(refreshCookie).isNotNull();

        // Reject Employed when education has a future endYear
        mockMvc.perform(patch("/api/v1/me/profile")
                        .cookie(accessCookie)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "employmentStatus": "Employed",
                                  "educations": [
                                    {
                                      "qualification": "undergrad",
                                      "institution": "ABC University",
                                      "fieldOfStudy": "CSE",
                                      "startYear": "2024",
                                      "endYear": "2028"
                                    }
                                  ]
                                }
                                """))
                .andExpect(status().isBadRequest());

        // Refresh token rotation succeeds
        mockMvc.perform(post("/api/v1/auth/refresh").cookie(refreshCookie))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.user.username").value("newstudent1"));

        // Submit and list feedback
        mockMvc.perform(post("/api/v1/feedback")
                        .cookie(accessCookie)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "feedbackType": "SITE_SUGGESTION",
                                  "targetType": "GENERAL",
                                  "content": "Great platform!"
                                }
                                """))
                .andExpect(status().isCreated());

        mockMvc.perform(get("/api/v1/feedback").cookie(accessCookie))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1));

        // Logout succeeds
        mockMvc.perform(post("/api/v1/auth/logout").cookie(accessCookie))
                .andExpect(status().isNoContent());
    }

    private Cookie loginAndGetAccessCookie(String email, String password) throws Exception {
        MvcResult res = mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "email": "%s",
                                  "password": "%s"
                                }
                                """.formatted(email, password)))
                .andExpect(status().isOk())
                .andReturn();
        Cookie cookie = res.getResponse().getCookie("access_token");
        assertThat(cookie).isNotNull();
        return cookie;
    }
}
