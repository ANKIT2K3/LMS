package com.lms;

import com.lms.auth.AuthService;
import com.lms.auth.RegisterRequest;
import com.lms.auth.Role;
import com.lms.auth.UserRepo;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.time.Instant;
import java.util.UUID;
import java.util.stream.Stream;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT,
        properties = "app.cors.allowed-origins=https://learner.example.test, http://localhost:5173")
class TrainerWorkflowIntegrationTests {
    @Autowired AuthService auth;
    @Autowired UserRepo users;
    @Autowired JdbcTemplate jdbc;
    @Value("${local.server.port}") int port;

    private final HttpClient http = HttpClient.newHttpClient();
    private final JsonMapper json = new JsonMapper();

    @Test
    void trainerCohortSessionAndMaterialsUseTheSharedLearnerData() throws Exception {
        Account trainer = register(Role.TRAINER);
        Account otherTrainer = register(Role.TRAINER);
        Account learner = register(Role.LEARNER);
        assertEquals(401, request(401, null, "GET", "/trainer/dashboard", null).statusCode());
        request(403, learner, "GET", "/trainer/dashboard", null);
        assertEquals(trainer.id(), get(trainer, "/trainer/profile").path("userId").asLong());
        assertTrue(get(trainer, "/trainer/locations").isArray());

        long id = parse(request(201, trainer, "POST", "/trainer/courses", """
                {"title":"Integrated cohort","trainingMode":"ONLINE","status":"PUBLISHED"}
                """)).path("id").asLong();
        String course = "/trainer/courses/" + id;
        request(404, otherTrainer, "GET", course, null);
        request(201, trainer, "POST", course + "/contents", """
                {"title":"Recording","contentUrl":"https://example.test/recording"}
                """);
        assertEquals("Recording", get(trainer, course + "/contents").path(0).path("title").asText());

        long session = parse(request(201, trainer, "POST", course + "/sessions", schedule("Integrated session")))
                .path("id").asLong();
        assertEquals(session, get(trainer, course + "/sessions").path(0).path("id").asLong());
        request(201, trainer, "POST", "/trainer/sessions/" + session + "/materials", """
                {"title":"Slides","materialUrl":"https://example.test/slides","materialType":"SLIDE"}
                """);
        String sessionDetail = "/sessions/" + session;
        assertTrue(get(null, sessionDetail).path("data").path("materials").isEmpty());
        assertTrue(get(learner, sessionDetail).path("data").path("materials").isEmpty());
        assertTrue(get(otherTrainer, sessionDetail).path("data").path("meetingUrl").isNull());
        assertEquals("Slides", get(trainer, sessionDetail).path("data").path("materials")
                .path(0).path("title").asText());

        long enrollment = parse(request(200, trainer, "POST", course + "/enrollments", assignment(learner)))
                .path("assigned").path(0).path("enrollmentId").asLong();
        assertTrue(enrollment > 0);
        assertEquals("Slides", get(learner, sessionDetail).path("data").path("materials")
                .path(0).path("title").asText());
        assertEquals(id, get(learner, "/learner/my-cohorts").path("data").path(0).path("courseId").asLong());
        request(409, learner, "POST", "/learner/cohorts/" + id + "/enroll", null);
        String progress = "/trainer/enrollments/" + enrollment + "/progress";
        request(404, otherTrainer, "PATCH", progress, """
                {"status":"COMPLETED"}
                """);
        assertEquals("COMPLETED", parse(request(200, trainer, "PATCH", progress, """
                {"status":"COMPLETED"}
                """)).path("progressStatus").asText());
        assertEquals(1, get(trainer, "/trainer/dashboard").path("learners").path("completed").asLong());

        jdbc.update("""
                UPDATE sessions SET start_at = CURRENT_TIMESTAMP - INTERVAL '2 hours',
                                    end_at = CURRENT_TIMESTAMP - INTERVAL '1 hour'
                WHERE session_id = ?
                """, session);
        JsonNode upcoming = get(learner, "/learner/sessions/upcoming").path("data");
        assertEquals(1, upcoming.size());
        assertEquals(session, upcoming.path(0).path("sessionId").asLong());
        assertEquals(id, upcoming.path(0).path("cohort").path("id").asLong());
        assertEquals("Slides", upcoming.path(0).path("materials").path(0).path("title").asText());
        assertTrue(get(learner, "/learner/sessions/history").path("data").isEmpty());

        String checkIn = "/trainer/sessions/" + session;
        request(200, trainer, "POST", checkIn + "/start", null);
        String token = get(trainer, checkIn + "/attendance-qr").path("data").path("token").asText();
        request(201, learner, "POST", "/learner/attendance/scan", scanBody(token));
        assertAttendance(get(trainer, checkIn + "/attendance").path("data"), learner, "ONGOING");

        long cancelled = parse(request(201, trainer, "POST", course + "/sessions", schedule("Cancelled session")))
                .path("id").asLong();
        request(200, trainer, "POST", "/trainer/sessions/" + cancelled + "/cancel", """
                {"reason":"Trainer unavailable"}
                """);
        assertTrue(get(learner, "/learner/sessions/upcoming").path("data").isEmpty());
        assertTrue(get(learner, "/learner/sessions/completed").path("data").isEmpty());
        JsonNode history = get(learner, "/learner/sessions/history").path("data");
        assertEquals(1, history.size());
        assertEquals(cancelled, history.path(0).path("sessionId").asLong());
        assertEquals("CANCELLED", history.path(0).path("status").asText());
    }

    @Test
    void trainerCanStartAnEventForLearnerAttendanceAndReviewAnonymousFeedback() throws Exception {
        Account trainer = register(Role.TRAINER);
        Account otherTrainer = register(Role.TRAINER);
        Account learner = register(Role.LEARNER);
        Account otherLearner = register(Role.LEARNER);
        long event = parse(request(201, trainer, "POST", "/trainer/events", schedule("Integrated event")))
                .path("id").asLong();
        String eventDetails = "/events/" + event;
        JsonNode preview = get(learner, eventDetails).path("data");
        assertEquals(event, preview.path("eventId").asLong());
        assertEquals(1, preview.path("remainingSeats").asInt());
        assertTrue(preview.path("meetingUrl").isNull());
        assertEquals(learner.id(), parse(request(200, trainer, "POST", "/trainer/events/" + event + "/enrollments",
                assignment(learner))).path("assigned").path(0).path("learnerId").asLong());
        request(409, otherLearner, "POST", "/learner/events/" + event + "/enroll", null);
        JsonNode registered = get(learner, eventDetails).path("data");
        assertTrue(registered.path("registered").asBoolean());
        assertEquals(0, registered.path("remainingSeats").asInt(-1));
        assertEquals(1, registered.path("confirmedRegistrations").asInt());
        assertFalse(registered.path("meetingUrl").isNull());

        JsonNode upcoming = get(learner, "/learner/sessions/upcoming").path("data");
        assertEquals(1, upcoming.size());
        assertEquals(event, upcoming.path(0).path("sessionId").asLong());
        assertEquals("Integrated event", upcoming.path(0).path("title").asText());
        assertTrue(upcoming.path(0).path("cohort").isNull());

        String session = "/trainer/sessions/" + event;
        assertEquals("SCHEDULED", get(trainer, session + "/attendance").path("data").path("status").asText());
        assertTrue(get(trainer, session + "/attendance").path("data").path("records").isEmpty());
        request(401, null, "GET", session + "/attendance", null);
        request(403, learner, "GET", session + "/attendance", null);
        request(403, otherTrainer, "GET", session + "/attendance", null);
        request(409, trainer, "GET", session + "/attendance-qr", null);
        assertEquals("ONGOING", parse(request(200, trainer, "POST", session + "/start", null)).path("status").asText());
        assertFalse(get(null, eventDetails).path("data").path("registrationOpen").asBoolean(true));
        request(409, otherLearner, "POST", "/learner/events/" + event + "/enroll", null);
        assertEquals(event, get(learner, "/learner/sessions/ongoing").path("data").path(0).path("sessionId").asLong());
        assertTrue(get(learner, "/learner/sessions/upcoming").path("data").isEmpty());
        assertTrue(get(learner, "/learner/sessions/history").path("data").isEmpty());
        assertTrue(get(otherLearner, "/learner/sessions/ongoing").path("data").isEmpty());
        request(403, otherTrainer, "GET", session + "/attendance-qr", null);
        String qr = get(trainer, session + "/attendance-qr").path("data").path("token").asText();
        assertFalse(qr.isBlank());
        request(403, otherLearner, "POST", "/learner/attendance/scan", scanBody(qr));
        request(201, learner, "POST", "/learner/attendance/scan", scanBody(qr));
        request(409, learner, "POST", "/learner/attendance/scan", scanBody(qr));
        assertEquals(event, get(learner, "/learner/attendance/history").path("data").path("records")
                .path(0).path("sessionId").asLong());
        assertAttendance(get(trainer, session + "/attendance").path("data"), learner, "ONGOING");

        assertEquals("COMPLETED", parse(request(200, trainer, "POST", session + "/complete", null)).path("status").asText());
        assertEquals(event, get(learner, "/learner/sessions/completed").path("data").path(0).path("sessionId").asLong());
        assertEquals(event, get(learner, "/learner/sessions/history").path("data").path(0).path("sessionId").asLong());
        assertTrue(get(learner, "/learner/sessions/ongoing").path("data").isEmpty());
        request(410, learner, "POST", "/learner/attendance/scan", scanBody(qr));
        request(409, trainer, "GET", session + "/attendance-qr", null);
        assertAttendance(get(trainer, session + "/attendance").path("data"), learner, "COMPLETED");
        request(200, learner, "POST", "/learner/sessions/" + event + "/feedback", """
                {"rating":4,"comment":"Helpful example"}
                """);
        assertEquals(event, get(learner, "/learner/feedback/session-ids").path("data").path(0).asLong());
        request(404, otherTrainer, "GET", session + "/feedback", null);
        JsonNode comments = get(trainer, session + "/feedback").path("comments");
        assertEquals("Helpful example", comments.path(0).path("comment").asText());
        assertFalse(comments.path(0).has("learnerId"));
        assertFalse(comments.path(0).has("learnerName"));
        assertEquals(1, get(trainer, "/trainer/feedback").path("totalResponses").asLong());
    }

    @Test
    void exactlyOneLearnerCanClaimTheLastEventSeat() throws Exception {
        Account trainer = register(Role.TRAINER);
        Account first = register(Role.LEARNER);
        Account second = register(Role.LEARNER);
        long event = parse(request(201, trainer, "POST", "/trainer/events", schedule("One seat")))
                .path("id").asLong();
        URI address = URI.create("http://127.0.0.1:" + port + "/api/learner/events/" + event + "/enroll");

        var attempts = Stream.of(first, second).map(learner -> http.sendAsync(
                HttpRequest.newBuilder(address).timeout(Duration.ofSeconds(10))
                        .header("Authorization", "Bearer " + learner.token())
                        .POST(HttpRequest.BodyPublishers.noBody()).build(),
                HttpResponse.BodyHandlers.ofString())).toList();

        assertEquals(java.util.List.of(201, 409),
                attempts.stream().map(attempt -> attempt.join().statusCode()).sorted().toList());
        JsonNode availability = get(null, "/events/" + event).path("data");
        assertEquals(1, availability.path("confirmedRegistrations").asInt());
        assertEquals(0, availability.path("remainingSeats").asInt(-1));

        long cancelled = parse(request(201, trainer, "POST", "/trainer/events", schedule("Cancelled event", 4)))
                .path("id").asLong();
        request(200, trainer, "POST", "/trainer/sessions/" + cancelled + "/cancel",
                "{\"reason\":\"Trainer unavailable\"}");
        request(409, first, "POST", "/learner/events/" + cancelled + "/enroll", null);
        assertEquals(1, get(null, "/events/" + cancelled).path("data").path("remainingSeats").asInt());
    }

    @Test
    void cohortCapacityIsSharedByLearnerRegistrationTrainerAssignmentAndSessions() throws Exception {
        Account trainer = register(Role.TRAINER);
        Account first = register(Role.LEARNER);
        Account second = register(Role.LEARNER);
        Account third = register(Role.LEARNER);
        String body = """
                {"title":"Limited cohort","trainingMode":"ONLINE","status":"PUBLISHED","capacity":%d}
                """;
        request(400, trainer, "POST", "/trainer/courses", body.formatted(0));
        long cohort = parse(request(201, trainer, "POST", "/trainer/courses", body.formatted(1)))
                .path("id").asLong();
        String trainerCourse = "/trainer/courses/" + cohort;
        String learnerCourse = "/learner/cohorts/" + cohort;
        String catalogueCourse = "/cohorts/" + cohort;
        long sessionId = parse(request(201, trainer, "POST", trainerCourse + "/sessions",
                schedule("Session using the cohort limit").replace("\"capacity\":1", "\"capacity\":20")))
                .path("id").asLong();
        assertEquals(1, get(trainer, "/trainer/sessions/" + sessionId).path("capacity").asInt());
        assertEquals(1, get(first, "/sessions/" + sessionId).path("data").path("capacity").asInt());
        assertEquals(1, get(first, catalogueCourse).path("data").path("remainingSeats").asInt());

        var learnerAttempt = http.sendAsync(HttpRequest.newBuilder(
                        URI.create("http://127.0.0.1:" + port + "/api" + learnerCourse + "/enroll"))
                .timeout(Duration.ofSeconds(10)).header("Authorization", "Bearer " + first.token())
                .POST(HttpRequest.BodyPublishers.noBody()).build(), HttpResponse.BodyHandlers.ofString());
        JsonNode assigned = parse(request(200, trainer, "POST", trainerCourse + "/enrollments", assignment(second)));
        int registrationStatus = learnerAttempt.join().statusCode();
        assertTrue(registrationStatus == 201 || registrationStatus == 409, learnerAttempt.join().body());
        assertEquals(1, assigned.path("assigned").size() + (registrationStatus == 201 ? 1 : 0));
        JsonNode roster = get(trainer, trainerCourse + "/enrollments");
        assertEquals(1, roster.size());
        JsonNode full = get(first, catalogueCourse).path("data");
        assertEquals(1, full.path("confirmedRegistrations").asInt());
        assertEquals(0, full.path("remainingSeats").asInt(-1));
        request(409, third, "POST", learnerCourse + "/enroll", null);

        request(204, trainer, "DELETE", "/trainer/enrollments/" + roster.path(0).path("enrollmentId").asLong(), null);
        assertEquals(1, get(first, catalogueCourse).path("data").path("remainingSeats").asInt());
        request(201, third, "POST", learnerCourse + "/enroll", null);
        request(200, trainer, "PUT", trainerCourse, body.formatted(2));
        assertEquals(2, get(trainer, "/trainer/sessions/" + sessionId).path("capacity").asInt());
        assertEquals(2, get(first, "/sessions/" + sessionId).path("data").path("capacity").asInt());
        assertEquals(1, get(first, catalogueCourse).path("data").path("remainingSeats").asInt());
        request(201, first, "POST", learnerCourse + "/enroll", null);
        request(409, trainer, "PUT", trainerCourse, body.formatted(1));
    }

    private static void assertAttendance(JsonNode attendance, Account learner, String status) {
        assertEquals(status, attendance.path("status").asText());
        assertEquals(1, attendance.path("presentCount").asInt());
        assertEquals(60, attendance.path("durationMinutes").asInt());
        assertEquals(1.0, attendance.path("totalHours").asDouble());
        JsonNode records = attendance.path("records");
        assertEquals(1, records.size());
        assertEquals(learner.id(), records.path(0).path("learnerId").asLong());
        assertEquals("PRESENT", records.path(0).path("attendanceStatus").asText());
        assertEquals(60, records.path(0).path("creditedMinutes").asInt());
        assertFalse(records.path(0).path("markedAt").asText().isBlank());
    }

    private static String scanBody(String token) {
        return """
                {"token":"%s"}
                """.formatted(token);
    }

    private Account register(Role role) {
        RegisterRequest request = new RegisterRequest();
        request.setFullName("Integration " + role.name());
        request.setEmail("workflow-" + UUID.randomUUID() + "@example.test");
        request.setPassword("Integration-password-123");
        request.setRole(role);
        String token = auth.register(request).getToken();
        return new Account(users.findByEmail(request.getEmail()).orElseThrow().getId(), token);
    }

    private static String assignment(Account learner) {
        return """
                {"learnerIds":[%s]}
                """.formatted(learner.id());
    }

    private static String schedule(String title) {
        return schedule(title, 3);
    }

    private static String schedule(String title, long daysAhead) {
        return """
                {"title":"%s","trainingMode":"ONLINE","meetingLink":"https://example.test/join",
                 "startAt":"%s","durationMinutes":60,"capacity":1}
                """.formatted(title, Instant.now().plus(Duration.ofDays(daysAhead)));
    }

    private JsonNode get(Account account, String path) throws Exception {
        return parse(request(200, account, "GET", path, null));
    }

    private JsonNode parse(HttpResponse<String> response) {
        return json.readTree(response.body());
    }

    private HttpResponse<String> request(int status, Account account, String method, String path, String body)
            throws Exception {
        var builder = HttpRequest.newBuilder(URI.create("http://127.0.0.1:" + port + "/api" + path))
                .timeout(Duration.ofSeconds(10));
        if (account != null) builder.header("Authorization", "Bearer " + account.token());
        if (body != null) builder.header("Content-Type", "application/json");
        var response = http.send(builder.method(method, body == null ? HttpRequest.BodyPublishers.noBody()
                : HttpRequest.BodyPublishers.ofString(body)).build(), HttpResponse.BodyHandlers.ofString());
        assertEquals(status, response.statusCode(), () -> method + " " + path + " " + response.body());
        return response;
    }

    private record Account(long id, String token) {}
}
