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

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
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
        Long learnerId = jdbc.queryForObject("SELECT user_id FROM users WHERE email = 'sohel@example.com'", Long.class);
        jdbc.update("""
                INSERT INTO enrollments (learner_id, course_id)
                SELECT ?, course_id FROM courses WHERE title = 'Java Basics'
                ON CONFLICT (learner_id, course_id) DO NOTHING
                """, learnerId);
        LoginRequest login = new LoginRequest();
        login.setEmail("sohel@example.com");
        login.setPassword("sohel@example.com");
        login.setRole(Role.LEARNER);
        AuthResponse response = auth.login(login);
        assertEquals(learnerId, users.findByEmail(login.getEmail()).orElseThrow().getId());
        HttpResponse<String> courses = call("/api/learner/my-cohorts", response.getToken(), false);
        assertEquals(200, courses.statusCode(), courses.body());
        assertTrue(courses.body().contains("Java Basics"), courses.body());
        assertEquals(401, call("/api/learner/dashboard", "invalid", false).statusCode());
        assertEquals(200, call("/api/health", null, false).statusCode());
    }

    private HttpResponse<String> call(String path, String token, boolean post) throws Exception {
        var request = HttpRequest.newBuilder(URI.create("http://127.0.0.1:" + port + path));
        if (token != null) request.header("Authorization", "Bearer " + token);
        if (post) request.POST(HttpRequest.BodyPublishers.noBody());
        return HttpClient.newHttpClient().send(request.build(), HttpResponse.BodyHandlers.ofString());
    }
}
