package com.lms.lookup;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;

/** Resolves lookup rows (status, mode, progress...) by type code and lookup code. */
@Component
public class LookupService {
    public static final String TRAINING_MODE = "TRAINING_MODE";
    public static final String COURSE_STATUS = "COURSE_STATUS";
    public static final String PROGRESS_STATUS = "PROGRESS_STATUS";
    public static final String SESSION_STATUS = "SESSION_STATUS";

    private final LookupRepository lookups;

    public LookupService(LookupRepository lookups) {
        this.lookups = lookups;
    }

    public Lookup get(String typeCode, String code) {
        return lookups.findByType_TypeCodeAndCode(typeCode, code)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR,
                        "Missing lookup " + typeCode + "/" + code));
    }
}
