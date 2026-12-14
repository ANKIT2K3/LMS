package com.lms.trainer;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.lms.auth.UserAccount;
import com.lms.session.SessionContent;
import com.lms.session.SessionContentRepository;
import com.lms.session.SessionContentResponse;
import com.lms.session.SessionStatus;
import com.lms.session.TrainingSession;
import com.lms.session.TrainingSessionRepository;

/** Resources attached to a session. The trainer must own the session (or be the event's trainer). */
@Service
public class TrainerSessionContentService {
    private final SessionContentRepository contents;
    private final TrainingSessionRepository sessions;

    public TrainerSessionContentService(SessionContentRepository contents, TrainingSessionRepository sessions) {
        this.contents = contents;
        this.sessions = sessions;
    }

    @Transactional
    public SessionContentResponse add(UserAccount trainer, Long sessionId, ContentRequest r) {
        TrainingSession session = requireSession(trainer, sessionId);
        if (session.getStatus() == SessionStatus.CANCELLED) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Cancelled sessions cannot receive new content");
        }
        SessionContent content = SessionContent.create();
        content.setSession(session);
        content.setSequenceNo(r.sequenceNo() != null ? r.sequenceNo() : contents.maxSequence(sessionId) + 1);
        apply(content, r);
        return SessionContentResponse.from(contents.saveAndFlush(content));
    }

    @Transactional(readOnly = true)
    public List<SessionContentResponse> list(UserAccount trainer, Long sessionId) {
        requireSession(trainer, sessionId);
        return contents.findBySession_IdOrderBySequenceNoAscIdAsc(sessionId).stream()
                .map(SessionContentResponse::from).toList();
    }

    @Transactional
    public SessionContentResponse update(UserAccount trainer, Long sessionId, Long contentId, ContentRequest r) {
        requireSession(trainer, sessionId);
        SessionContent content = find(sessionId, contentId);
        apply(content, r);
        if (r.sequenceNo() != null) {
            content.setSequenceNo(r.sequenceNo());
        }
        return SessionContentResponse.from(contents.saveAndFlush(content));
    }

    @Transactional
    public void delete(UserAccount trainer, Long sessionId, Long contentId) {
        requireSession(trainer, sessionId);
        contents.delete(find(sessionId, contentId));
    }

    private TrainingSession requireSession(UserAccount trainer, Long sessionId) {
        return sessions.findByIdAndTrainerId(sessionId, trainer.getId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Session not found"));
    }

    private SessionContent find(Long sessionId, Long contentId) {
        return contents.findByIdAndSession_Id(contentId, sessionId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Content not found"));
    }

    private void apply(SessionContent content, ContentRequest r) {
        content.setTitle(r.title().trim());
        content.setContentUrl(r.contentUrl().trim());
        content.setDurationMinutes(r.durationMinutes());
    }
}
