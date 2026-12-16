package com.lms.session;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class LearnerSessionService {

    private final TrainingSessionRepository sessions;
    private final SessionMaterialRepository materials;

    public LearnerSessionService(TrainingSessionRepository sessions,
                                  SessionMaterialRepository materials) {
        this.sessions = sessions;
        this.materials = materials;
    }

    // ── Public catalog ────────────────────────────────────────────────────────

    /** All sessions — cohort sessions + events combined (catalog browse). */
    @Transactional(readOnly = true)
    public List<SessionDetail> getAllSessions() {
        List<SessionDetailRow> rows = sessions.findAllSessions();
        Map<Long, List<MaterialInfo>> matsBySession = batchLoadMaterials(
                rows.stream().map(SessionDetailRow::getSession_id).toList());
        return rows.stream()
                .map(r -> toDetail(r, matsBySession.getOrDefault(r.getSession_id(), List.of())))
                .toList();
    }

    /** All events — standalone sessions not linked to any cohort. */
    @Transactional(readOnly = true)
    public List<EventDetail> getAllEvents() {
        List<SessionDetailRow> rows = sessions.findAllEvents();
        Map<Long, List<MaterialInfo>> matsBySession = batchLoadMaterials(
                rows.stream().map(SessionDetailRow::getSession_id).toList());
        return rows.stream()
                .map(r -> toEventDetail(r, matsBySession.getOrDefault(r.getSession_id(), List.of())))
                .toList();
    }

    /** Single session or event by ID. */
    @Transactional(readOnly = true)
    public SessionDetail getSessionById(Long sessionId) {
        SessionDetailRow r = sessions.findSessionDetailById(sessionId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Session not found"));
        List<MaterialInfo> mats = fetchMaterials(sessionId);
        return toDetail(r, mats);
    }

    /** Single standalone event by ID — response uses eventId instead of sessionId. */
    @Transactional(readOnly = true)
    public EventDetail getEventById(Long eventId) {
        SessionDetailRow r = sessions.findSessionDetailById(eventId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Event not found"));
        List<MaterialInfo> mats = fetchMaterials(eventId);
        return toEventDetail(r, mats);
    }

    /** All sessions belonging to a cohort. */
    @Transactional(readOnly = true)
    public List<SessionDetail> getSessionsByCohort(Long cohortId) {
        return toDetails(sessions.findSessionsByCohortId(cohortId));
    }

    // ── Learner — events (standalone, direct enrollment) ─────────────────────

    /** All events the learner is directly enrolled in (session_id enrollments, course_id IS NULL). */
    @Transactional(readOnly = true)
    public List<SessionDetail> getEnrolledEvents(Long learnerId) {
        return toDetails(sessions.findEnrolledEventsForLearner(learnerId));
    }

    /** Upcoming SCHEDULED events the learner is directly enrolled in. */
    @Transactional(readOnly = true)
    public List<SessionDetail> getUpcomingEvents(Long learnerId) {
        return toDetails(sessions.findUpcomingEventsForLearner(learnerId));
    }

    // ── Learner — cohort sessions (via cohort enrollment) ────────────────────

    /** Upcoming SCHEDULED cohort sessions from the learner's cohort enrollments. */
    @Transactional(readOnly = true)
    public List<SessionDetail> getUpcomingCohortSessions(Long learnerId) {
        return toDetails(sessions.findUpcomingCohortSessionsForLearner(learnerId));
    }

    /** Upcoming sessions across direct event and cohort enrollments. */
    @Transactional(readOnly = true)
    public List<SessionDetail> getUpcomingSessions(Long learnerId) {
        return java.util.stream.Stream.concat(
                        getUpcomingCohortSessions(learnerId).stream(),
                        getUpcomingEvents(learnerId).stream())
                .sorted(java.util.Comparator.comparing(SessionDetail::startAt))
                .toList();
    }

    /** Sessions that have started and have not ended, across both enrollment types. */
    @Transactional(readOnly = true)
    public List<SessionDetail> getOngoingSessions(Long learnerId) {
        return enrolledSessionDetails(learnerId).stream()
                .filter(session -> "ONGOING".equals(session.status()))
                .toList();
    }

    // ── Learner — history & completed (all types) ─────────────────────────────

    /** All past sessions/events (start_at < NOW) across both direct and cohort enrollments. */
    @Transactional(readOnly = true)
    public List<SessionDetail> getSessionHistory(Long learnerId) {
        Instant now = Instant.now();
        return enrolledSessionDetails(learnerId).stream()
                .filter(session -> session.startAt() != null && session.startAt().isBefore(now))
                .toList();
    }

    private List<SessionDetail> enrolledSessionDetails(Long learnerId) {
        List<SessionDetailRow> rows = sessions.findSessionHistoryForLearner(learnerId);
        Map<Long, List<MaterialInfo>> matsBySession = batchLoadMaterials(
                rows.stream().map(SessionDetailRow::getSession_id).toList());
        return rows.stream()
                .map(r -> toDetail(r, matsBySession.getOrDefault(r.getSession_id(), List.of())))
                .toList();
    }

    /** Completed sessions/events across both direct and cohort enrollments. */
    @Transactional(readOnly = true)
    public List<SessionDetail> getCompletedSessions(Long learnerId) {
        return toDetails(sessions.findCompletedSessionsForLearner(learnerId));
    }

    // ── Mapper ────────────────────────────────────────────────────────────────

    private List<MaterialInfo> fetchMaterials(Long sessionId) {
        return materials.findBySession_IdOrderBySortOrderAscIdAsc(sessionId)
                .stream()
                .map(m -> new MaterialInfo(m.getId(), m.getTitle(), m.getMaterialUrl(),
                        m.getMaterialType().name(), m.getSortOrder()))
                .toList();
    }

    private List<SessionDetail> toDetails(List<SessionDetailRow> rows) {
        Map<Long, List<MaterialInfo>> matsBySession = batchLoadMaterials(
                rows.stream().map(SessionDetailRow::getSession_id).toList());
        return rows.stream()
                .map(row -> toDetail(row, matsBySession.getOrDefault(row.getSession_id(), List.of())))
                .toList();
    }

    /** Fetch materials for multiple sessions in a single query, grouped by session ID. */
    private Map<Long, List<MaterialInfo>> batchLoadMaterials(List<Long> sessionIds) {
        if (sessionIds.isEmpty()) return Map.of();
        return materials.findAllBySessionIds(sessionIds)
                .stream()
                .collect(Collectors.groupingBy(
                        material -> material.getSession().getId(),
                        Collectors.mapping(
                                m -> new MaterialInfo(m.getId(), m.getTitle(), m.getMaterialUrl(),
                                        m.getMaterialType().name(), m.getSortOrder()),
                                Collectors.toList())));
    }

    private static SessionDetail toDetail(SessionDetailRow r, List<MaterialInfo> mats) {
        TrainerInfo trainer = new TrainerInfo(
                r.getTrainer_id(), r.getTrainer_name(), r.getTrainer_email());

        LocationInfo location = r.getLocation_id() == null ? null
                : new LocationInfo(r.getLocation_id(), r.getLocation_name(), r.getCity_name());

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
                r.getMeeting_url(),
                r.getStart_at(),
                r.getEnd_at(),
                r.getCapacity(),
                r.getSession_status(),
                r.getSession_training_mode(),
                r.getSession_progress_status(),
                r.getSession_duration_hours(),
                trainer,
                location,
                cohort,
                mats);
    }

    private static EventDetail toEventDetail(SessionDetailRow r, List<MaterialInfo> mats) {
        TrainerInfo  trainer  = new TrainerInfo(r.getTrainer_id(), r.getTrainer_name(), r.getTrainer_email());
        LocationInfo location = r.getLocation_id() == null ? null
                : new LocationInfo(r.getLocation_id(), r.getLocation_name(), r.getCity_name());
        return new EventDetail(
                r.getSession_id(),
                r.getSession_title(),
                r.getSession_description(),
                r.getVenue(),
                r.getMeeting_url(),
                r.getStart_at(),
                r.getEnd_at(),
                r.getCapacity(),
                r.getSession_status(),
                r.getSession_training_mode(),
                r.getSession_progress_status(),
                r.getSession_duration_hours(),
                trainer,
                location,
                mats);
    }

    // ── Response records ──────────────────────────────────────────────────────

    public record TrainerInfo(Long id, String name, String email) {}

    public record LocationInfo(Long id, String name, String city) {}

    public record MaterialInfo(Long id, String title, String materialUrl, String materialType, int sortOrder) {}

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
            String     meetingUrl,
            Instant    startAt,
            Instant    endAt,
            Integer    capacity,
            String     status,
            String     trainingMode,
            String     progressStatus,
            BigDecimal durationHours,
            TrainerInfo    trainer,
            LocationInfo   location,
            CohortInfo     cohort,
            List<MaterialInfo> materials) {}

    /**
     * Standalone event detail — uses eventId instead of sessionId.
     * No cohort field since events are never linked to a cohort.
     */
    public record EventDetail(
            Long       eventId,
            String     title,
            String     description,
            String     venue,
            String     meetingUrl,
            Instant    startAt,
            Instant    endAt,
            Integer    capacity,
            String     status,
            String     trainingMode,
            String     progressStatus,
            BigDecimal durationHours,
            TrainerInfo    trainer,
            LocationInfo   location,
            List<MaterialInfo> materials) {}
}
