package com.lms.trainer;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.lms.auth.UserAccount;
import com.lms.session.MaterialType;
import com.lms.session.SessionMaterial;
import com.lms.session.SessionMaterialRepository;
import com.lms.session.SessionMaterialResponse;
import com.lms.session.SessionStatus;
import com.lms.session.TrainingSession;
import com.lms.session.TrainingSessionRepository;

/** Materials attached to a session. The trainer must own the session (cohort session or event). */
@Service
public class TrainerSessionMaterialService {
    private final SessionMaterialRepository materials;
    private final TrainingSessionRepository sessions;

    public TrainerSessionMaterialService(SessionMaterialRepository materials, TrainingSessionRepository sessions) {
        this.materials = materials;
        this.sessions = sessions;
    }

    @Transactional
    public SessionMaterialResponse add(UserAccount trainer, Long sessionId, MaterialRequest r) {
        TrainingSession session = requireSession(trainer, sessionId);
        if (session.getStatus() == SessionStatus.CANCELLED) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Cancelled sessions cannot receive new materials");
        }
        SessionMaterial material = SessionMaterial.create();
        material.setSession(session);
        material.setSortOrder(r.sortOrder() != null ? r.sortOrder() : materials.maxSortOrder(sessionId) + 1);
        apply(material, r);
        return SessionMaterialResponse.from(materials.saveAndFlush(material));
    }

    @Transactional(readOnly = true)
    public List<SessionMaterialResponse> list(UserAccount trainer, Long sessionId) {
        requireSession(trainer, sessionId);
        return materials.findBySession_IdOrderBySortOrderAscIdAsc(sessionId).stream()
                .map(SessionMaterialResponse::from).toList();
    }

    @Transactional
    public SessionMaterialResponse update(UserAccount trainer, Long sessionId, Long materialId, MaterialRequest r) {
        requireSession(trainer, sessionId);
        SessionMaterial material = find(sessionId, materialId);
        apply(material, r);
        if (r.sortOrder() != null) {
            material.setSortOrder(r.sortOrder());
        }
        return SessionMaterialResponse.from(materials.saveAndFlush(material));
    }

    @Transactional
    public void delete(UserAccount trainer, Long sessionId, Long materialId) {
        requireSession(trainer, sessionId);
        materials.delete(find(sessionId, materialId));
    }

    private TrainingSession requireSession(UserAccount trainer, Long sessionId) {
        return sessions.findByIdAndTrainerId(sessionId, trainer.getId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Session not found"));
    }

    private SessionMaterial find(Long sessionId, Long materialId) {
        return materials.findByIdAndSession_Id(materialId, sessionId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Material not found"));
    }

    private void apply(SessionMaterial material, MaterialRequest r) {
        material.setTitle(r.title().trim());
        material.setMaterialUrl(r.materialUrl().trim());
        material.setMaterialType(r.materialType() != null ? r.materialType() : MaterialType.DOCUMENT);
    }
}
