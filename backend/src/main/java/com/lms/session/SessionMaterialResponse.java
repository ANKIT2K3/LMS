package com.lms.session;

import java.time.Instant;

public record SessionMaterialResponse(Long id, Long sessionId, String title, String materialUrl,
                                      MaterialType materialType, Integer sortOrder, Instant createdAt) {
    public static SessionMaterialResponse from(SessionMaterial m) {
        return new SessionMaterialResponse(m.getId(), m.getSession().getId(), m.getTitle(), m.getMaterialUrl(),
                m.getMaterialType(), m.getSortOrder(), m.getCreatedAt());
    }
}
