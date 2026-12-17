package com.lms.trainer;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.lms.auth.User;
import com.lms.course.Course;
import com.lms.course.TrainingMode;
import com.lms.learner.EnrollmentRepository;
import com.lms.enrollment.ProgressStatus;
import com.lms.location.Location;
import com.lms.location.LocationRepository;
import com.lms.session.SessionResponse;
import com.lms.session.SessionScope;
import com.lms.session.SessionStatus;
import com.lms.session.TrainingSession;
import com.lms.session.TrainingSessionRepository;

/** Cohort sessions (created by trainers) and events (assigned to trainers, not created by them). */
@Service
public class TrainerScheduleService {

    private final TrainingSessionRepository sessions;
    private final CourseAccess access;
    private final LocationRepository locations;
        private final EnrollmentRepository enrollments;

    public TrainerScheduleService(TrainingSessionRepository sessions, CourseAccess access,
                                  LocationRepository locations, EnrollmentRepository enrollments) {
        this.sessions = sessions;
        this.access = access;
        this.locations = locations;
        this.enrollments = enrollments;
    }

    // ---------- cohort sessions ----------

    @Transactional
    public SessionResponse schedule(User trainer, Long courseId, SessionRequest r) {
        Course course = access.requireEditable(trainer, courseId);
        TrainingSession session = TrainingSession.create();
        session.setCourse(course);
        session.setTrainerId(trainer.getId());
        session.setStatus(SessionStatus.SCHEDULED);
        session.setProgressStatus(ProgressStatus.NOT_STARTED);
        apply(session, course, trainer, r, 0L);
        return SessionResponse.from(sessions.saveAndFlush(session));
    }
        /** A standalone session: no cohort, owned by the trainer who creates it. */
    @Transactional
    public SessionResponse createEvent(User trainer, SessionRequest r) {
        TrainingSession session = TrainingSession.create();
        session.setCourse(null);
        session.setTrainerId(trainer.getId());
        session.setStatus(SessionStatus.SCHEDULED);
        session.setProgressStatus(ProgressStatus.NOT_STARTED);
        apply(session, null, trainer, r, 0L);
        return SessionResponse.from(sessions.saveAndFlush(session));
    }

    @Transactional(readOnly = true)
    public List<SessionResponse> forCourse(User trainer, Long courseId) {
        access.requireOwned(trainer, courseId);
        return sessions.findByCourse_IdAndTrainerIdOrderByStartAtAscIdAsc(courseId, trainer.getId()).stream().map(SessionResponse::from).toList();
    }

    /** All sessions assigned to the trainer (cohort sessions and events), or only upcoming scheduled ones. */
        @Transactional(readOnly = true)
        public List<SessionResponse> mine(User trainer, SessionScope scope, Long courseId, TrainingMode mode) {
        Instant now = Instant.now();
        List<TrainingSession> all = sessions.findDetailedByTrainerIdOrderByStartAtAscIdAsc(trainer.getId()).stream()
                .filter(s -> courseId == null || courseId.equals(s.getCourseId()))
                .filter(s -> mode == null || s.getTrainingMode() == mode)
                .toList();
        List<TrainingSession> picked = switch (scope) {
            case UPCOMING -> all.stream().filter(s -> isUpcoming(s, now)).toList();
            case PAST -> {
                List<TrainingSession> past = new ArrayList<>(all.stream().filter(s -> !isUpcoming(s, now)).toList());
                Collections.reverse(past);
                yield past;
            }
            case ALL -> all;
        };
        return picked.stream().map(SessionResponse::from).toList();
    }

    private static boolean isUpcoming(TrainingSession s, Instant now) {
        return (s.getStatus() == SessionStatus.SCHEDULED || s.getStatus() == SessionStatus.ONGOING)
                && !s.getEndAt().isBefore(now);
    }

    /** Only cohort sessions can be edited; event details are not owned by trainers. */
       @Transactional
    public SessionResponse update(User trainer, Long sessionId, SessionRequest r) {
        TrainingSession session = requireScheduled(trainer, sessionId);
        if (session.isEvent() && r.capacity() != null
                && r.capacity() < enrollments.countBySession_Id(sessionId)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Capacity cannot be lower than the number of confirmed registrations");
        }
        apply(session, session.getCourse(), trainer, r, session.getId());
        return SessionResponse.from(sessions.saveAndFlush(session));
    }

    // ---------- events ----------

    @Transactional(readOnly = true)
    public List<SessionResponse> events(User trainer) {
        return sessions.findByCourseIsNullAndTrainerIdOrderByStartAtAscIdAsc(trainer.getId()).stream()
                .map(SessionResponse::from).toList();
    }

    @Transactional(readOnly = true)
    public SessionResponse event(User trainer, Long eventId) {
        return SessionResponse.from(sessions.findByIdAndTrainerIdAndCourseIsNull(eventId, trainer.getId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Event not found")));
    }

    // ---------- shared by cohort sessions and events ----------

    @Transactional
    public SessionResponse cancel(User trainer, Long sessionId, String reason) {
        TrainingSession session = requireScheduled(trainer, sessionId);
        session.setStatus(SessionStatus.CANCELLED);
        session.setCancelReason(reason.trim());
        return SessionResponse.from(sessions.saveAndFlush(session));
    }

        /** Any session or event assigned to this trainer. */
    @Transactional(readOnly = true)
    public SessionResponse get(User trainer, Long sessionId) {
        return SessionResponse.from(find(trainer, sessionId));
    }

    /** Only scheduled cohort sessions with no learner records can be deleted; others must be cancelled. */
    @Transactional
    public void delete(User trainer, Long sessionId) {
        TrainingSession session = findForUpdate(trainer, sessionId);
        if (session.getStatus() != SessionStatus.SCHEDULED) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Only scheduled sessions can be deleted; cancel it instead");
        }
        if (enrollments.countBySession_Id(sessionId) > 0) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This session has learner records; cancel it instead");
        }
        sessions.delete(session);
    }

    @Transactional
    public SessionResponse complete(User trainer, Long sessionId) {
        TrainingSession session = findForUpdate(trainer, sessionId);
        if (session.getStatus() != SessionStatus.SCHEDULED && session.getStatus() != SessionStatus.ONGOING) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Only scheduled or ongoing sessions can be completed");
        }
        session.setStatus(SessionStatus.COMPLETED);
        session.setProgressStatus(ProgressStatus.COMPLETED);
        return SessionResponse.from(sessions.saveAndFlush(session));
    }
    @Transactional
    public SessionResponse start(User trainer, Long sessionId) {
        TrainingSession session = requireScheduled(trainer, sessionId);
        session.setStatus(SessionStatus.ONGOING);
        session.setProgressStatus(ProgressStatus.IN_PROGRESS);
        return SessionResponse.from(sessions.saveAndFlush(session));
}

    private TrainingSession find(User trainer, Long sessionId) {
        return sessions.findByIdAndTrainerId(sessionId, trainer.getId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Session not found"));
    }

    private TrainingSession requireScheduled(User trainer, Long sessionId) {
        TrainingSession session = findForUpdate(trainer, sessionId);
        if (session.getStatus() != SessionStatus.SCHEDULED) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Only scheduled sessions can be changed");
        }
        return session;
    }

    private TrainingSession findForUpdate(User trainer, Long sessionId) {
        return sessions.findOwnedForUpdate(sessionId, trainer.getId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Session not found"));
    }

        private void apply(TrainingSession session, Course course, User trainer, SessionRequest r,
                       Long excludeId) {
        Instant start = r.startAt().toInstant();
        Instant end = r.endAt() != null ? r.endAt().toInstant()
                : r.durationMinutes() != null ? start.plus(Duration.ofMinutes(r.durationMinutes())) : null;
        if (end == null) {
            throw TrainerCourseService.badRequest("Provide endAt or durationMinutes");
        }
        if (!end.isAfter(start)) {
            throw TrainerCourseService.badRequest("endAt must be after startAt");
        }
        if (start.isBefore(Instant.now())) {
            throw TrainerCourseService.badRequest("A session must start in the future");
        }
        if (sessions.countOverlapping(trainer.getId(), start, end, excludeId) > 0) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "You already have a scheduled session that overlaps this time");
        }

        // A cohort session always uses its cohort's mode. Only a standalone event chooses its own.
        TrainingMode mode;
        if (course != null) {
            mode = course.getTrainingMode();
            if (r.trainingMode() != null && r.trainingMode() != mode) {
                throw TrainerCourseService.badRequest(
                        "A session in this cohort must be " + mode + ", the same as its cohort");
            }
        } else {
            mode = r.trainingMode();
            if (mode == null) {
                throw TrainerCourseService.badRequest("trainingMode is required for a standalone event");
            }
        }
        String title = r.title() != null && !r.title().isBlank() ? r.title().trim()
                : (course != null ? course.getTitle() : null);
        if (title == null) {
            throw TrainerCourseService.badRequest("A title is required for a standalone event");
        }

        Location location = null;
        String venue = null;
        String meetingLink = null;
        if (mode == TrainingMode.ONLINE) {
            if (r.locationId() != null) {
                throw TrainerCourseService.badRequest("Online sessions cannot have a locationId");
            }
            if (r.meetingLink() == null || r.meetingLink().isBlank()) {
                throw TrainerCourseService.badRequest("Online sessions require a meetingLink");
            }
            meetingLink = r.meetingLink().trim();
        } else {
            Long locationId = r.locationId() != null ? r.locationId()
                    : (course != null && course.getLocation() != null ? course.getLocation().getId() : null);
            if (locationId != null) {
                location = locations.findByIdAndActiveTrue(locationId).orElseThrow(
                        () -> TrainerCourseService.badRequest("Unknown or inactive locationId " + locationId));
            }
            venue = r.venue() == null || r.venue().isBlank()
                    ? (location == null ? null : location.getName())
                    : r.venue().trim();
            if (venue == null) {
                throw TrainerCourseService.badRequest("Offline sessions require a venue");
            }
        }

        BigDecimal hours = r.durationHours() != null ? r.durationHours()
                : BigDecimal.valueOf(Duration.between(start, end).toMinutes())
                        .divide(BigDecimal.valueOf(60), 2, RoundingMode.HALF_UP);

        session.setTitle(title);
        session.setDescription(r.description() == null || r.description().isBlank() ? null : r.description().trim());
        session.setTrainingMode(mode);
        session.setLocation(location);
        session.setVenue(venue);
        session.setMeetingLink(meetingLink);
        session.setStartAt(start);
        session.setEndAt(end);
        session.setCapacity(course == null ? r.capacity() : null);
        session.setDurationHours(hours);
    }
}
