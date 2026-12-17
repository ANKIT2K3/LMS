package com.lms.session;
import java.time.Instant;

public enum SessionStatus {
    SCHEDULED, ONGOING, COMPLETED, CANCELLED;

    public boolean acceptsRegistration(Instant endAt, Instant now) {
        return this == SCHEDULED && endAt.isAfter(now);
    }
}
