package com.lms.session;

import java.util.List;
import org.springframework.data.repository.Repository;

public interface TrainingSessionRepository extends Repository<TrainingSession, Long> {
    List<TrainingSession> findByTrainerIdOrderByStartAtAscIdAsc(long trainerId);
}
