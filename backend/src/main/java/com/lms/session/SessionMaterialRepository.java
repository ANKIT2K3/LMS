package com.lms.session;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface SessionMaterialRepository
        extends JpaRepository<SessionMaterial, Long> {

    // ----- Trainer side -----

    Optional<SessionMaterial> findByIdAndSession_Id(
            Long id, Long sessionId);

    List<SessionMaterial> findBySession_IdOrderBySortOrderAscIdAsc(
            Long sessionId);

    @Query("""
            SELECT COALESCE(MAX(m.sortOrder), 0)
            FROM SessionMaterial m
            WHERE m.session.id = :sessionId
            """)
    int maxSortOrder(@Param("sessionId") Long sessionId);

    // ----- Learner side -----

    /** All materials for a single session, ordered by sort order. */
    default List<SessionMaterial> findBySessionIdOrderBySortOrderAsc(
            Long sessionId) {
        return findBySession_IdOrderBySortOrderAscIdAsc(sessionId);
    }

    /** All materials for a batch of sessions in one query. */
    @Query("""
            SELECT m FROM SessionMaterial m
            WHERE m.session.id IN :ids
            ORDER BY m.session.id ASC, m.sortOrder ASC, m.id ASC
            """)
    List<SessionMaterial> findAllBySessionIds(
            @Param("ids") Collection<Long> ids);
}