package com.lms.session;

import java.util.Collection;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface SessionMaterialRepository extends JpaRepository<SessionMaterial, Long> {

    /** All materials for a single session, ordered by sort_order. */
    List<SessionMaterial> findBySessionIdOrderBySortOrderAsc(Long sessionId);

    /** All materials for a batch of sessions in one query, ordered by session then sort_order. */
    @Query("SELECT m FROM SessionMaterial m WHERE m.sessionId IN :ids ORDER BY m.sessionId ASC, m.sortOrder ASC")
    List<SessionMaterial> findAllBySessionIds(@Param("ids") Collection<Long> ids);
}
