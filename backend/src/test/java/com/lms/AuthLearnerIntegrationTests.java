package com.lms;

import com.lms.auth.*;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT,
        properties = "app.cors.allowed-origins=https://learner.example.test, http://localhost:5173")
class AuthLearnerIntegrationTests {
    @Autowired AuthService auth;
    @Autowired UserRepo users;
    @Autowired JdbcTemplate jdbc;
    @Autowired PasswordEncoder passwords;
    @Value("${local.server.port}") int port;

    @Test
    void registrationAndEnrollmentUseTheSameLearnerUser() throws Exception {
        String email = "integration-" + UUID.randomUUID() + "@example.com";
        RegisterRequest request = new RegisterRequest();
        request.setFullName("Integration Learner");
        request.setEmail(email);
        request.setPassword("Integration-password-123");
        request.setRole(Role.LEARNER);
        AuthResponse registered = auth.register(request);
        User user = users.findByEmail(email).orElseThrow();
        assertEquals("LEARNER", user.getRole().getCode());
        assertTrue(passwords.matches(request.getPassword(), user.getPassword()));
        assertNotEquals(request.getPassword(), user.getPassword());
        assertNull(jdbc.queryForObject("SELECT to_regclass('public.user_table')::text", String.class));
        assertNull(jdbc.queryForObject("SELECT to_regclass('public.user_roles')::text", String.class));

        Long course = jdbc.queryForObject("SELECT min(course_id) FROM courses", Long.class);
        HttpResponse<String> enrollment = call("/api/learner/cohorts/" + course + "/enroll", registered.getToken(), true);
        assertEquals(201, enrollment.statusCode(), enrollment.body());
        assertEquals(1, jdbc.queryForObject("SELECT count(*) FROM enrollments WHERE learner_id = ? AND course_id = ?",
                Integer.class, user.getId(), course));
        assertEquals(200, call("/api/learner/dashboard", registered.getToken(), false).statusCode());
        assertEquals(403, call("/api/trainer/dashboard", registered.getToken(), false).statusCode());

        LoginRequest login = new LoginRequest();
        login.setEmail(email);
        login.setPassword(request.getPassword());
        login.setRole(Role.LEARNER);
        assertEquals(Role.LEARNER, auth.login(login).getRole());
        login.setRole(Role.TRAINER);
        assertThrows(IllegalArgumentException.class, () -> auth.login(login));
        request.setRole(Role.TRAINER);
        assertThrows(IllegalArgumentException.class, () -> auth.register(request));
        assertEquals("LEARNER", users.findByEmail(email).orElseThrow().getRole().getCode());

        user.setActive(false);
        users.save(user);
        assertEquals(401, call("/api/learner/dashboard", registered.getToken(), false).statusCode());
    }

    @Test
    void demoLoginUsesTheExistingSeededProfileAndRejectsInvalidTokens() throws Exception {
        String email = jdbc.queryForObject("""
                SELECT email FROM users
                WHERE email IN ('rahul@example.com', 'sohel@example.com')
                ORDER BY email
                LIMIT 1
                """, String.class);
        Long learnerId = jdbc.queryForObject("SELECT user_id FROM users WHERE email = ?", Long.class, email);
        jdbc.update("""
                INSERT INTO enrollments (learner_id, course_id)
                SELECT ?, course_id FROM courses WHERE title = 'Java Basics'
                ON CONFLICT (learner_id, course_id) DO NOTHING
                """, learnerId);
        LoginRequest login = new LoginRequest();
        login.setEmail(email);
        login.setPassword(email);
        login.setRole(Role.LEARNER);
        AuthResponse response = auth.login(login);
        assertEquals(learnerId, users.findByEmail(login.getEmail()).orElseThrow().getId());
        HttpResponse<String> courses = call("/api/learner/my-cohorts", response.getToken(), false);
        assertEquals(200, courses.statusCode(), courses.body());
        assertTrue(courses.body().contains("Java Basics"), courses.body());
        assertEquals(401, call("/api/learner/dashboard", "invalid", false).statusCode());
        assertEquals(200, call("/api/health", null, false).statusCode());
    }

    @Test
    void submittedFeedbackSessionIdsBelongToTheSignedInLearner() throws Exception {
        String token = registerLearner();
        String otherToken = registerLearner();
        Long sessionId = jdbc.queryForObject("SELECT min(session_id) FROM sessions WHERE course_id IS NULL", Long.class);
        String feedbackIds = "/api/learner/feedback/session-ids";
        String feedback = "/api/learner/sessions/" + sessionId + "/feedback";
        assertTrue(call(feedbackIds, token, false).body().contains("\"data\":[]"));
        assertEquals(401, call(feedbackIds, null, false).statusCode());
        assertEquals(201, call("/api/learner/events/" + sessionId + "/enroll", token, true).statusCode());

        var submit = HttpRequest.newBuilder(URI.create("http://127.0.0.1:" + port + feedback))
                .header("Authorization", "Bearer " + token)
                .header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString("""
                        {"rating":5,"comment":"Helpful session"}
                        """)).build();
        HttpClient client = HttpClient.newHttpClient();
        assertEquals(200, client.send(submit, HttpResponse.BodyHandlers.ofString()).statusCode());
        assertEquals(409, client.send(submit, HttpResponse.BodyHandlers.ofString()).statusCode());

        HttpResponse<String> submitted = call(feedbackIds, token, false);
        assertEquals(200, submitted.statusCode(), submitted.body());
        assertTrue(submitted.body().contains("\"data\":[" + sessionId + "]"), submitted.body());
        HttpResponse<String> other = call(feedbackIds, otherToken, false);
        assertEquals(200, other.statusCode(), other.body());
        assertTrue(other.body().contains("\"data\":[]"), other.body());
    }

    @Test
    void corsPreflightAllowsOnlyConfiguredOrigins() throws Exception {
        for (String origin : new String[]{"https://learner.example.test", "http://localhost:5173"}) {
            HttpResponse<String> allowed = preflight(origin);
            assertEquals(200, allowed.statusCode());
            assertEquals(origin, allowed.headers().firstValue("Access-Control-Allow-Origin").orElseThrow());
        }
        HttpResponse<String> denied = preflight("https://unlisted.example.test");
        assertEquals(403, denied.statusCode());
        assertTrue(denied.headers().firstValue("Access-Control-Allow-Origin").isEmpty());
    }

    private String registerLearner() {
        RegisterRequest request = new RegisterRequest();
        request.setFullName("Feedback Learner");
        request.setEmail("feedback-" + UUID.randomUUID() + "@example.com");
        request.setPassword("Integration-password-123");
        request.setRole(Role.LEARNER);
        return auth.register(request).getToken();
    }

    private HttpResponse<String> preflight(String origin) throws Exception {
        var request = HttpRequest.newBuilder(URI.create("http://127.0.0.1:" + port + "/api/learner/feedback/session-ids"))
                .header("Origin", origin)
                .header("Access-Control-Request-Method", "GET")
                .header("Access-Control-Request-Headers", "Authorization")
                .method("OPTIONS", HttpRequest.BodyPublishers.noBody()).build();
        return HttpClient.newHttpClient().send(request, HttpResponse.BodyHandlers.ofString());
    }

    private HttpResponse<String> call(String path, String token, boolean post) throws Exception {
        var request = HttpRequest.newBuilder(URI.create("http://127.0.0.1:" + port + path));
        if (token != null) request.header("Authorization", "Bearer " + token);
        if (post) request.POST(HttpRequest.BodyPublishers.noBody());
        return HttpClient.newHttpClient().send(request.build(), HttpResponse.BodyHandlers.ofString());
    }
}
