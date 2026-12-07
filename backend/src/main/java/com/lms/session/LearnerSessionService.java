package com.lms.session;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class LearnerSessionService {

    private final TrainingSessionRepository sessions;

    public LearnerSessionService(TrainingSessionRepository sessions) {
        this.sessions = sessions;
    }

    // ── Public catalog ────────────────────────────────────────────────────────

    /** All sessions — cohort sessions + events combined (catalog browse). */
    @Transactional(readOnly = true)
    public List<SessionDetail> getAllSessions() {
        return sessions.findAllSessions()
                .stream().map(LearnerSessionService::toDetail).toList();
    }

    /** All events — standalone sessions not linked to any cohort. */
    @Transactional(readOnly = true)
    public List<EventDetail> getAllEvents() {
        return sessions.findAllEvents()
                .stream().map(LearnerSessionService::toEventDetail).toList();
    }

    /** Single session or event by ID. */
    @Transactional(readOnly = true)
    public SessionDetail getSessionById(Long sessionId) {
        return sessions.findSessionDetailById(sessionId)
                .map(LearnerSessionService::toDetail)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Session not found"));
    }

    /** Single standalone event by ID — response uses eventId instead of sessionId. */
    @Transactional(readOnly = true)
    public EventDetail getEventById(Long eventId) {
        SessionDetailRow r = sessions.findSessionDetailById(eventId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Event not found"));
        return toEventDetail(r);
    }

    /** All sessions belonging to a cohort. */
    @Transactional(readOnly = true)
    public List<SessionDetail> getSessionsByCohort(Long cohortId) {
        return sessions.findSessionsByCohortId(cohortId)
                .stream().map(LearnerSessionService::toDetail).toList();
    }

    // ── Learner — events (standalone, direct enrollment) ─────────────────────

    /** All events the learner is directly enrolled in (session_id enrollments, course_id IS NULL). */
    @Transactional(readOnly = true)
    public List<SessionDetail> getEnrolledEvents(Long learnerId) {
        return sessions.findEnrolledEventsForLearner(learnerId)
                .stream().map(LearnerSessionService::toDetail).toList();
    }

    /** Upcoming SCHEDULED events the learner is directly enrolled in. */
    @Transactional(readOnly = true)
    public List<SessionDetail> getUpcomingEvents(Long learnerId) {
        return sessions.findUpcomingEventsForLearner(learnerId)
                .stream().map(LearnerSessionService::toDetail).toList();
    }

    // ── Learner — cohort sessions (via cohort enrollment) ────────────────────

    /** Upcoming SCHEDULED cohort sessions from the learner's cohort enrollments. */
    @Transactional(readOnly = true)
    public List<SessionDetail> getUpcomingCohortSessions(Long learnerId) {
        return sessions.findUpcomingCohortSessionsForLearner(learnerId)
                .stream().map(LearnerSessionService::toDetail).toList();
    }

    // ── Learner — history & completed (all types) ─────────────────────────────

    /** All past sessions/events (start_at < NOW) across both direct and cohort enrollments. */
    @Transactional(readOnly = true)
    public List<SessionDetail> getSessionHistory(Long learnerId) {
        return sessions.findSessionHistoryForLearner(learnerId)
                .stream().map(LearnerSessionService::toDetail).toList();
    }

    /** Completed sessions/events across both direct and cohort enrollments. */
    @Transactional(readOnly = true)
    public List<SessionDetail> getCompletedSessions(Long learnerId) {
        return sessions.findCompletedSessionsForLearner(learnerId)
                .stream().map(LearnerSessionService::toDetail).toList();
    }

    // ── Mapper ────────────────────────────────────────────────────────────────

    private static SessionDetail toDetail(SessionDetailRow r) {
        TrainerInfo trainer = new TrainerInfo(
                r.getTrainer_id(), r.getTrainer_name(), r.getTrainer_email());

        LocationInfo location = r.getLocation_id() == null ? null
                : new LocationInfo(r.getLocation_id(), r.getLocation_name(), r.getCity_name());

        // Cohort is null for standalone events
        CohortInfo cohort = r.getCohort_id() == null ? null
                : new CohortInfo(
                        r.getCohort_id(),
                        r.getCohort_title(),
                        r.getCohort_description(),
                        r.getCohort_start_date(),
                        r.getCohort_end_date(),
                        r.getCohort_duration_hours(),
                        r.getCohort_status(),
                        r.getCohort_progress_status());

        return new SessionDetail(
                r.getSession_id(),
                r.getSession_title(),
                r.getSession_description(),
                r.getVenue(),
                r.getStart_at(),
                r.getEnd_at(),
                r.getCapacity(),
                r.getSession_status(),
                r.getSession_training_mode(),
                r.getSession_progress_status(),
                r.getSession_duration_hours(),
                trainer,
                location,
                cohort);
    }

    private static EventDetail toEventDetail(SessionDetailRow r) {
        TrainerInfo  trainer  = new TrainerInfo(r.getTrainer_id(), r.getTrainer_name(), r.getTrainer_email());
        LocationInfo location = r.getLocation_id() == null ? null
                : new LocationInfo(r.getLocation_id(), r.getLocation_name(), r.getCity_name());
        return new EventDetail(
                r.getSession_id(),
                r.getSession_title(),
                r.getSession_description(),
                r.getVenue(),
                r.getStart_at(),
                r.getEnd_at(),
                r.getCapacity(),
                r.getSession_status(),
                r.getSession_training_mode(),
                r.getSession_progress_status(),
                r.getSession_duration_hours(),
                trainer,
                location);
    }

    // ── Response records ──────────────────────────────────────────────────────

    public record TrainerInfo(Long id, String name, String email) {}

    public record LocationInfo(Long id, String name, String city) {}

    /**
     * The cohort this session belongs to.
     * Null when the session is a standalone event (not part of any cohort).
     */
    public record CohortInfo(
            Long       id,
            String     title,
            String     description,
            LocalDate  startDate,
            LocalDate  endDate,
            BigDecimal durationHours,
            String     status,
            String     progressStatus) {}

    /**
     * Full detail for a session or event.
     * {@code cohort} is null when this is a standalone event.
     */
    public record SessionDetail(
            Long       sessionId,
            String     title,
            String     description,
            String     venue,
            Instant    startAt,
            Instant    endAt,
            Integer    capacity,
            String     status,
            String     trainingMode,
            String     progressStatus,
            BigDecimal durationHours,
            TrainerInfo  trainer,
            LocationInfo location,
            CohortInfo   cohort) {}

    /**
     * Standalone event detail — uses eventId instead of sessionId.
     * No cohort field since events are never linked to a cohort.
     */
    public record EventDetail(
            Long       eventId,
            String     title,
            String     description,
            String     venue,
            Instant    startAt,
            Instant    endAt,
            Integer    capacity,
            String     status,
            String     trainingMode,
            String     progressStatus,
            BigDecimal durationHours,
            TrainerInfo  trainer,
            LocationInfo location) {}
}
