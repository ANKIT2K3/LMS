package com.lms.session;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.Repository;
import org.springframework.data.repository.query.Param;

public interface SessionContentRepository extends Repository<SessionContent, Long> {
    SessionContent saveAndFlush(SessionContent content);

    void delete(SessionContent content);

    Optional<SessionContent> findByIdAndSession_Id(Long id, Long sessionId);

    List<SessionContent> findBySession_IdOrderBySequenceNoAscIdAsc(Long sessionId);

    @Query("SELECT COALESCE(MAX(c.sequenceNo), 0) FROM SessionContent c WHERE c.session.id = :sessionId")
    int maxSequence(@Param("sessionId") Long sessionId);
}