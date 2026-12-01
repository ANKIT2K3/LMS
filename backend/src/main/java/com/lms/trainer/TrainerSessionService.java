package com.lms.trainer;

import com.lms.session.TrainingSessionRepository;
import java.time.Instant;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class TrainerSessionService {
    private final TrainingSessionRepository sessions;

    public TrainerSessionService(TrainingSessionRepository sessions) {
        this.sessions = sessions;
    }

    @Transactional(readOnly = true)
    public List<SessionSummary> listAssignedSessions(long trainerId) {
        return sessions.findByTrainerIdOrderByStartAtAscIdAsc(trainerId).stream()
                .map(session -> new SessionSummary(session.getId(), session.getCourseId(),
                        session.getTitle(), session.getVenue(), session.getStartAt(),
                        session.getEndAt(), session.getCapacity()))
                .toList();
    }

    public record SessionSummary(Long id, Long courseId, String title, String venue,
                                 Instant startAt, Instant endAt, Integer capacity) {
    }
}
