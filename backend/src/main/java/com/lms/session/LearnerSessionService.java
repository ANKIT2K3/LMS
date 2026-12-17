package com.lms.session;

import com.lms.auth.LmsUserDetails;
import com.lms.auth.Role;
import com.lms.learner.EnrollmentRepository;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;
import java.util.stream.Stream;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class LearnerSessionService {

    private final TrainingSessionRepository sessions;
    private final SessionMaterialRepository materials;
    private final EnrollmentRepository enrollments;

    public LearnerSessionService(TrainingSessionRepository sessions,
                                  SessionMaterialRepository materials, EnrollmentRepository enrollments) {
        this.sessions = sessions;
        this.materials = materials;
        this.enrollments = enrollments;
    }

    // ── Public catalog ────────────────────────────────────────────────────────

    /** All sessions — cohort sessions + events combined (catalog browse). */
    @Transactional(readOnly = true)
    public List<SessionDetail> getAllSessions() {
        return sessions.findAllSessions().stream().map(row -> toDetail(row, false, List.of())).toList();
    }

    /** All events — standalone sessions not linked to any cohort. */
    @Transactional(readOnly = true)
    public List<EventDetail> getAllEvents() {
        return sessions.findAllEvents().stream()
                .map(row -> toEventDetail(row, false, List.of(), null, null, false))
                .toList();
    }

    /** Single session or event by ID. */
    @Transactional(readOnly = true)
    public SessionDetail getSessionById(Long sessionId, LmsUserDetails principal) {
        SessionDetailRow r = sessions.findSessionDetailById(sessionId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Session not found"));
        boolean canAccess = canAccessResources(r, principal);
        return toDetail(r, canAccess, canAccess ? fetchMaterials(sessionId) : List.of());
    }

    /** Single standalone event by ID — response uses eventId instead of sessionId. */
    @Transactional(readOnly = true)
    public EventDetail getEventById(Long eventId, LmsUserDetails principal) {
        SessionDetailRow r = sessions.findSessionDetailById(eventId)
                .filter(row -> row.getCohort_id() == null)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Event not found"));
        boolean registered = isEnrolled(r, principal);
        boolean canAccess = registered || isOwningTrainer(r, principal);
        long confirmed = enrollments.countBySession_Id(eventId);
        Long remaining = r.getCapacity() == null ? null : Math.max(0L, r.getCapacity() - confirmed);
        return toEventDetail(r, canAccess, canAccess ? fetchMaterials(eventId) : List.of(),
                confirmed, remaining, registered);
    }

    /** All sessions belonging to a cohort. */
    @Transactional(readOnly = true)
    public List<SessionDetail> getSessionsByCohort(Long cohortId) {
        return sessions.findSessionsByCohortId(cohortId).stream()
                .map(row -> toDetail(row, false, List.of())).toList();
    }

    private boolean canAccessResources(SessionDetailRow row, LmsUserDetails principal) {
        return isOwningTrainer(row, principal) || isEnrolled(row, principal);
    }

    private static boolean isOwningTrainer(SessionDetailRow row, LmsUserDetails principal) {
        return principal != null && principal.getActiveRole() == Role.TRAINER
                && row.getTrainer_id().equals(principal.getAccount().getId());
    }

    private boolean isEnrolled(SessionDetailRow row, LmsUserDetails principal) {
        if (principal == null || principal.getActiveRole() != Role.LEARNER) return false;
        Long learnerId = principal.getAccount().getId();
        return row.getCohort_id() == null
                ? enrollments.existsByLearner_IdAndSession_Id(learnerId, row.getSession_id())
                : enrollments.existsByLearner_IdAndCourse_Id(learnerId, row.getCohort_id());
    }

    // ── Learner — events (standalone, direct enrollment) ─────────────────────

    /** All events the learner is directly enrolled in (session_id enrollments, course_id IS NULL). */
    @Transactional(readOnly = true)
    public List<SessionDetail> getEnrolledEvents(Long learnerId) {
        return toDetails(sessions.findEnrolledEventsForLearner(learnerId));
    }

    /** Scheduled events the learner is directly enrolled in. */
    @Transactional(readOnly = true)
    public List<SessionDetail> getUpcomingEvents(Long learnerId) {
        return toDetails(sessions.findUpcomingEventsForLearner(learnerId));
    }

    // ── Learner — cohort sessions (via cohort enrollment) ────────────────────

    /** Scheduled cohort sessions from the learner's cohort enrollments. */
    @Transactional(readOnly = true)
    public List<SessionDetail> getUpcomingCohortSessions(Long learnerId) {
        return toDetails(sessions.findUpcomingCohortSessionsForLearner(learnerId));
    }

    /** Scheduled sessions across direct event and cohort enrollments. */
    @Transactional(readOnly = true)
    public List<SessionDetail> getUpcomingSessions(Long learnerId) {
        return Stream.concat(
                        getUpcomingCohortSessions(learnerId).stream(),
                        getUpcomingEvents(learnerId).stream())
                .sorted(Comparator.comparing(SessionDetail::startAt).thenComparing(SessionDetail::sessionId))
                .toList();
    }

    /** Sessions marked ONGOING across both enrollment types. */
    @Transactional(readOnly = true)
    public List<SessionDetail> getOngoingSessions(Long learnerId) {
        return toDetails(sessions.findEnrolledSessionsByStatuses(learnerId, List.of(SessionStatus.ONGOING.name())));
    }

    // ── Learner — history & completed (all types) ─────────────────────────────

    /** Terminal session history across both direct and cohort enrollments. */
    @Transactional(readOnly = true)
    public List<SessionDetail> getSessionHistory(Long learnerId) {
        return toDetails(sessions.findEnrolledSessionsByStatuses(learnerId,
                List.of(SessionStatus.COMPLETED.name(), SessionStatus.CANCELLED.name())));
    }

    /** Completed sessions/events across both direct and cohort enrollments. */
    @Transactional(readOnly = true)
    public List<SessionDetail> getCompletedSessions(Long learnerId) {
        return toDetails(sessions.findEnrolledSessionsByStatuses(learnerId, List.of(SessionStatus.COMPLETED.name())));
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
                .map(row -> toDetail(row, true, matsBySession.getOrDefault(row.getSession_id(), List.of())))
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

    private static SessionDetail toDetail(SessionDetailRow r, boolean canAccess, List<MaterialInfo> mats) {
        TrainerInfo trainer = new TrainerInfo(
                r.getTrainer_id(), r.getTrainer_name(), canAccess ? r.getTrainer_email() : null);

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
                canAccess ? r.getMeeting_url() : null,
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

    private static EventDetail toEventDetail(SessionDetailRow r, boolean canAccess, List<MaterialInfo> mats,
                                             Long confirmed, Long remaining, boolean registered) {
        TrainerInfo  trainer  = new TrainerInfo(r.getTrainer_id(), r.getTrainer_name(), canAccess ? r.getTrainer_email() : null);
        LocationInfo location = r.getLocation_id() == null ? null
                : new LocationInfo(r.getLocation_id(), r.getLocation_name(), r.getCity_name());
        return new EventDetail(
                r.getSession_id(),
                r.getSession_title(),
                r.getSession_description(),
                r.getVenue(),
                canAccess ? r.getMeeting_url() : null,
                r.getStart_at(),
                r.getEnd_at(),
                r.getCapacity(),
                r.getSession_status(),
                r.getSession_training_mode(),
                r.getSession_progress_status(),
                r.getSession_duration_hours(),
                trainer,
                location,
                mats,
                confirmed,
                remaining,
                registered,
                SessionStatus.valueOf(r.getSession_status()).acceptsRegistration(r.getEnd_at(), Instant.now()));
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
            List<MaterialInfo> materials,
            Long confirmedRegistrations,
            Long remainingSeats,
            boolean registered,
            boolean registrationOpen) {}
}
