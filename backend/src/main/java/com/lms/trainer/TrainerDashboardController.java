package com.lms.trainer;

import java.security.Principal;
import java.time.Instant;
import java.time.format.DateTimeParseException;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/trainer")
public class TrainerDashboardController {
    private final JdbcTemplate jdbc;

    public TrainerDashboardController(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @GetMapping("/dashboard")
    public DashboardResponse dashboard(Principal principal) {
        if (principal == null) throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);

        List<TrainerIdentity> trainers = jdbc.query("""
                SELECT u.user_id, u.full_name
                FROM users u JOIN roles r ON r.role_id = u.role_id
                WHERE lower(u.email) = lower(?) AND r.role_code = 'TRAINER' AND u.is_active = TRUE
                """, (rs, row) -> new TrainerIdentity(rs.getLong("user_id"), rs.getString("full_name")), principal.getName());
        if (trainers.isEmpty()) throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Active trainer account not found");
        TrainerIdentity trainer = trainers.getFirst();
        long trainerId = trainer.id();

        long courses = count("""
                SELECT count(DISTINCT c.course_id) FROM courses c
                LEFT JOIN course_supporting_trainers s ON s.course_id = c.course_id
                WHERE c.trainer_id = ? OR s.trainer_id = ?
                """, trainerId, trainerId);
        long sessions = count("SELECT count(*) FROM sessions WHERE trainer_id = ?", trainerId);
        long upcoming = count("""
                SELECT count(*) FROM sessions s JOIN lookups l ON l.lookup_id = s.status_id
                WHERE s.trainer_id = ? AND s.start_at >= CURRENT_TIMESTAMP AND l.lookup_code <> 'CANCELLED'
                """, trainerId);
        long completed = count("""
                SELECT count(*) FROM sessions s JOIN lookups l ON l.lookup_id = s.status_id
                WHERE s.trainer_id = ? AND l.lookup_code = 'COMPLETED'
                """, trainerId);

        List<SessionItem> upcomingSessions = jdbc.query("""
                SELECT s.session_id, s.title, c.title AS course_title, s.venue, s.start_at, s.end_at,
                       s.capacity, mode.lookup_name AS training_mode, status.lookup_name AS status_name
                FROM sessions s
                JOIN courses c ON c.course_id = s.course_id
                JOIN lookups status ON status.lookup_id = s.status_id
                JOIN lookups mode ON mode.lookup_id = c.training_mode_id
                JOIN lookup_types mode_type ON mode_type.lookup_type_id = mode.lookup_type_id
                WHERE s.trainer_id = ? AND s.start_at >= CURRENT_TIMESTAMP AND status.lookup_code <> 'CANCELLED'
                  AND mode_type.type_code = 'TRAINING_MODE'
                ORDER BY s.start_at ASC LIMIT 6
                """, (rs, row) -> new SessionItem(rs.getLong("session_id"), rs.getString("title"),
                rs.getString("course_title"), rs.getString("venue"), rs.getTimestamp("start_at").toInstant(),
                rs.getTimestamp("end_at").toInstant(), (Integer) rs.getObject("capacity"),
                rs.getString("training_mode"), rs.getString("status_name")), trainerId);

        List<CourseItem> assignedCourses = jdbc.query("""
                SELECT DISTINCT c.course_id, c.title, c.start_date, c.end_date, c.duration_hours,
                       progress.lookup_name AS progress_status, mode.lookup_name AS training_mode
                FROM courses c
                LEFT JOIN course_supporting_trainers support ON support.course_id = c.course_id
                JOIN lookups progress ON progress.lookup_id = c.progress_status_id
                JOIN lookups mode ON mode.lookup_id = c.training_mode_id
                WHERE c.trainer_id = ? OR support.trainer_id = ?
                ORDER BY c.start_date DESC NULLS LAST, c.course_id DESC LIMIT 6
                """, (rs, row) -> new CourseItem(rs.getLong("course_id"), rs.getString("title"),
                rs.getDate("start_date") == null ? null : rs.getDate("start_date").toLocalDate().toString(),
                rs.getDate("end_date") == null ? null : rs.getDate("end_date").toLocalDate().toString(),
                rs.getBigDecimal("duration_hours"), rs.getString("progress_status"), rs.getString("training_mode")), trainerId, trainerId);

        return new DashboardResponse(trainer.fullName(), new Metrics(courses, sessions, upcoming, completed),
                upcomingSessions, assignedCourses, Instant.now());
    }

    @PostMapping("/sessions")
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    public SessionItem createSession(Principal principal, @RequestBody CreateSessionRequest request) {
        if (principal == null) throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);
        if (request.courseId() == null || request.title() == null || request.title().isBlank()
                || request.startAt() == null || request.endAt() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Course, title, start time and end time are required");
        }

        final Instant startAt;
        final Instant endAt;
        try {
            startAt = Instant.parse(request.startAt());
            endAt = Instant.parse(request.endAt());
        } catch (DateTimeParseException ex) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid session date or time");
        }
        if (!endAt.isAfter(startAt)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "End time must be after start time");
        }
        if (request.capacity() != null && request.capacity() < 1) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Capacity must be greater than zero");
        }

        List<TrainerIdentity> trainers = jdbc.query("""
                SELECT u.user_id, u.full_name
                FROM users u JOIN roles r ON r.role_id = u.role_id
                WHERE lower(u.email) = lower(?) AND r.role_code = 'TRAINER' AND u.is_active = TRUE
                """, (rs, row) -> new TrainerIdentity(rs.getLong("user_id"), rs.getString("full_name")), principal.getName());
        if (trainers.isEmpty()) throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Active trainer account not found");
        long trainerId = trainers.getFirst().id();

        Long courseCount = jdbc.queryForObject("""
                SELECT count(*) FROM courses c
                LEFT JOIN course_supporting_trainers s ON s.course_id = c.course_id
                WHERE c.course_id = ? AND (c.trainer_id = ? OR s.trainer_id = ?)
                """, Long.class, request.courseId(), trainerId, trainerId);
        if (courseCount == null || courseCount == 0) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You are not assigned to this course");
        }

        Long statusId = jdbc.query("""
                SELECT l.lookup_id FROM lookups l
                JOIN lookup_types lt ON lt.lookup_type_id = l.lookup_type_id
                WHERE lt.type_code = 'SESSION_STATUS' AND l.lookup_code = 'SCHEDULED'
                """, rs -> rs.next() ? rs.getLong(1) : null);
        if (statusId == null) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR,
                    "SCHEDULED session status was not found. Check the lookup type and code in your database.");
        }

        Long sessionId = jdbc.queryForObject("""
                INSERT INTO sessions (course_id, trainer_id, title, venue, start_at, end_at, capacity, status_id)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?) RETURNING session_id
                """, Long.class, request.courseId(), trainerId, request.title().trim(),
                request.venue(), startAt, endAt, request.capacity(), statusId);

        return jdbc.queryForObject("""
                SELECT s.session_id, s.title, c.title AS course_title, s.venue, s.start_at, s.end_at,
                       s.capacity, mode.lookup_name AS training_mode, status.lookup_name AS status_name
                FROM sessions s
                JOIN courses c ON c.course_id = s.course_id
                JOIN lookups status ON status.lookup_id = s.status_id
                JOIN lookups mode ON mode.lookup_id = c.training_mode_id
                WHERE s.session_id = ?
                """, (rs, row) -> new SessionItem(rs.getLong("session_id"), rs.getString("title"),
                rs.getString("course_title"), rs.getString("venue"), rs.getTimestamp("start_at").toInstant(),
                rs.getTimestamp("end_at").toInstant(), (Integer) rs.getObject("capacity"),
                rs.getString("training_mode"), rs.getString("status_name")), sessionId);
    }

    private long count(String sql, Object... args) {
        Long value = jdbc.queryForObject(sql, Long.class, args);
        return value == null ? 0 : value;
    }

    private record TrainerIdentity(long id, String fullName) {}
    public record CreateSessionRequest(Long courseId, String title, String venue,
                                       String startAt, String endAt, Integer capacity) {}
    public record Metrics(long assignedCourses, long totalSessions, long upcomingSessions, long completedSessions) {}
    public record SessionItem(long id, String title, String courseTitle, String venue, Instant startAt,
                              Instant endAt, Integer capacity, String trainingMode, String status) {}
    public record CourseItem(long id, String title, String startDate, String endDate,
                             java.math.BigDecimal durationHours, String progressStatus, String trainingMode) {}
    public record DashboardResponse(String trainerName, Metrics metrics, List<SessionItem> upcomingSessions,
                                    List<CourseItem> assignedCourses, Instant generatedAt) {}
}
