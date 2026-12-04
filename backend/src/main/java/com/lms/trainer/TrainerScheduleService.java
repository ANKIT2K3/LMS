package com.lms.trainer;

import java.time.Instant;
import java.util.List;

import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.lms.auth.UserAccount;
import com.lms.course.Course;
import com.lms.course.TrainingMode;
import com.lms.lookup.LookupService;
import com.lms.session.SessionResponse;
import com.lms.session.TrainingSession;
import com.lms.session.TrainingSessionRepository;

/** Venue/date/time scheduling of offline classes. */
@Service
public class TrainerScheduleService {
    private static final String SCHEDULED = "SCHEDULED";

    private final TrainingSessionRepository sessions;
    private final CourseAccess access;
    private final LookupService lookups;

    public TrainerScheduleService(TrainingSessionRepository sessions, CourseAccess access, LookupService lookups) {
        this.sessions = sessions;
        this.access = access;
        this.lookups = lookups;
    }

    @Transactional
    public SessionResponse schedule(UserAccount trainer, Long courseId, SessionRequest r) {
        Course course = access.requireEditable(trainer, courseId);
        if (!TrainingMode.OFFLINE.name().equals(course.getTrainingMode().getCode())) {
            throw TrainerCourseService.badRequest("Classes can only be scheduled for offline courses");
        }
        TrainingSession session = TrainingSession.create();
        session.setCourse(course);
        session.setTrainerId(trainer.getId());
        session.setStatus(lookups.get(LookupService.SESSION_STATUS, SCHEDULED));
        apply(session, course, trainer, r, 0L);
        return SessionResponse.from(sessions.saveAndFlush(session));
    }

    @Transactional(readOnly = true)
    public List<SessionResponse> forCourse(UserAccount trainer, Long courseId) {
        access.requireOwned(trainer, courseId);
        return sessions.findByCourse_IdOrderByStartAtAscIdAsc(courseId).stream().map(SessionResponse::from).toList();
    }

    /** All of the trainer's classes, or only the scheduled ones that have not started yet. */
    @Transactional(readOnly = true)
    public List<SessionResponse> mine(UserAccount trainer, boolean upcomingOnly) {
        List<TrainingSession> found = upcomingOnly
                ? sessions.findUpcoming(trainer.getId(), Instant.now(), Pageable.unpaged())
                : sessions.findDetailedByTrainerIdOrderByStartAtAscIdAsc(trainer.getId());
        return found.stream().map(SessionResponse::from).toList();
    }

    @Transactional
    public SessionResponse update(UserAccount trainer, Long sessionId, SessionRequest r) {
        TrainingSession session = requireScheduled(trainer, sessionId);
        apply(session, session.getCourse(), trainer, r, session.getId());
        return SessionResponse.from(sessions.saveAndFlush(session));
    }

    @Transactional
    public SessionResponse cancel(UserAccount trainer, Long sessionId, String reason) {
        TrainingSession session = requireScheduled(trainer, sessionId);
        session.setStatus(lookups.get(LookupService.SESSION_STATUS, "CANCELLED"));
        session.setCancelReason(reason.trim());
        return SessionResponse.from(sessions.saveAndFlush(session));
    }

    @Transactional
    public SessionResponse complete(UserAccount trainer, Long sessionId) {
        TrainingSession session = requireScheduled(trainer, sessionId);
        session.setStatus(lookups.get(LookupService.SESSION_STATUS, "COMPLETED"));
        return SessionResponse.from(sessions.saveAndFlush(session));
    }

    private TrainingSession requireScheduled(UserAccount trainer, Long sessionId) {
        TrainingSession session = sessions.findByIdAndTrainerId(sessionId, trainer.getId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Session not found"));
        if (!SCHEDULED.equals(session.getStatus().getCode())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Only scheduled sessions can be changed");
        }
        return session;
    }

    private void apply(TrainingSession session, Course course, UserAccount trainer, SessionRequest r,
                       Long excludeId) {
        Instant start = r.startAt().toInstant();
        Instant end = r.endAt().toInstant();
        if (!end.isAfter(start)) {
            throw TrainerCourseService.badRequest("endAt must be after startAt");
        }
        if (start.isBefore(Instant.now())) {
            throw TrainerCourseService.badRequest("A class must start in the future");
        }
        if (sessions.countOverlapping(trainer.getId(), start, end, excludeId) > 0) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "You already have a scheduled class that overlaps this time");
        }
        String venue = r.venue() == null || r.venue().isBlank()
                ? (course.getLocation() == null ? null : course.getLocation().getName())
                : r.venue().trim();
        session.setTitle(r.title() == null || r.title().isBlank() ? course.getTitle() : r.title().trim());
        session.setVenue(venue);
        session.setStartAt(start);
        session.setEndAt(end);
        session.setCapacity(r.capacity());
    }
}
