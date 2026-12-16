package com.lms.session;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.Repository;
import org.springframework.data.repository.query.Param;

public interface SessionMaterialRepository extends Repository<SessionMaterial, Long> {
    SessionMaterial saveAndFlush(SessionMaterial material);

    void delete(SessionMaterial material);

    Optional<SessionMaterial> findByIdAndSession_Id(Long id, Long sessionId);

    List<SessionMaterial> findBySession_IdOrderBySortOrderAscIdAsc(Long sessionId);

    @Query("SELECT m FROM SessionMaterial m WHERE m.session.id IN :ids ORDER BY m.session.id, m.sortOrder, m.id")
    List<SessionMaterial> findAllBySessionIds(@Param("ids") Collection<Long> ids);

    @Query("SELECT COALESCE(MAX(m.sortOrder), 0) FROM SessionMaterial m WHERE m.session.id = :sessionId")
    int maxSortOrder(@Param("sessionId") Long sessionId);
}
