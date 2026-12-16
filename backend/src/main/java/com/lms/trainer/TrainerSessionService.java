package com.lms.trainer;

import com.lms.session.TrainingSessionRepository;
import java.math.BigDecimal;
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
                .map(s -> new SessionSummary(
                        s.getId(),
                        s.getCourseId(),       // nullable — null for standalone sessions
                        s.getTitle(),
                        s.getDescription(),
                        s.getTrainingMode().name(),
                        s.getVenue(),
                        s.getStartAt(),
                        s.getEndAt(),
                        s.getCapacity(),
                        s.getDurationHours(),
                        s.getProgressStatus().name(),
                        s.getStatus().name()))
                .toList();
    }

    public record SessionSummary(
            Long       id,
            Long       courseId,       // null = standalone session
            String     title,
            String     description,
            String     trainingMode,
            String     venue,
            Instant    startAt,
            Instant    endAt,
            Integer    capacity,
            BigDecimal durationHours,
            String     progressStatus,
            String     status) {}
}
