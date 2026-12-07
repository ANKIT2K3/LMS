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

    @Transactional(readOnly = true)
    public List<SessionDetail> getUpcomingSessions(Long learnerId) {
        return sessions.findUpcomingSessionsForLearner(learnerId)
                .stream().map(LearnerSessionService::toDetail).toList();
    }

    @Transactional(readOnly = true)
    public List<SessionDetail> getCompletedSessions(Long learnerId) {
        return sessions.findCompletedSessionsForLearner(learnerId)
                .stream().map(LearnerSessionService::toDetail).toList();
    }

    @Transactional(readOnly = true)
    public List<SessionDetail> getSessionsByCourse(Long courseId) {
        return sessions.findSessionsByCourseId(courseId)
                .stream().map(LearnerSessionService::toDetail).toList();
    }

    @Transactional(readOnly = true)
    public SessionDetail getSessionById(Long sessionId) {
        return sessions.findSessionDetailById(sessionId)
                .map(LearnerSessionService::toDetail)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Session not found"));
    }

    private static SessionDetail toDetail(SessionDetailRow r) {
        LocationInfo location = r.getLocation_id() == null ? null
                : new LocationInfo(r.getLocation_id(), r.getLocation_name(), r.getCity_name());

        CourseDetail course = new CourseDetail(
                r.getCourse_id(),
                r.getCourse_title(),
                r.getCourse_description(),
                r.getTraining_mode(),
                r.getCourse_start_date(),
                r.getCourse_end_date(),
                r.getDuration_hours(),
                r.getCourse_status(),
                r.getProgress_status(),
                new TrainerInfo(r.getTrainer_id(), r.getTrainer_name(), r.getTrainer_email()),
                location);

        return new SessionDetail(
                r.getSession_id(),
                r.getSession_title(),
                r.getVenue(),
                r.getStart_at(),
                r.getEnd_at(),
                r.getCapacity(),
                r.getSession_status(),
                course);
    }

    public record TrainerInfo(Long id, String name, String email) {}

    public record LocationInfo(Long id, String name, String city) {}

    public record CourseDetail(
            Long id,
            String title,
            String description,
            String trainingMode,
            LocalDate startDate,
            LocalDate endDate,
            BigDecimal durationHours,
            String status,
            String progressStatus,
            TrainerInfo trainer,
            LocationInfo location) {}

    public record SessionDetail(
            Long sessionId,
            String title,
            String venue,
            Instant startAt,
            Instant endAt,
            Integer capacity,
            String status,
            CourseDetail course) {}
}
