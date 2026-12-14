package com.lms.session;

public record SessionContentResponse(Long id, Long sessionId, String title, String contentUrl,
                                     Integer durationMinutes, Integer sequenceNo) {
    public static SessionContentResponse from(SessionContent c) {
        return new SessionContentResponse(c.getId(), c.getSession().getId(), c.getTitle(), c.getContentUrl(),
                c.getDurationMinutes(), c.getSequenceNo());
    }
}