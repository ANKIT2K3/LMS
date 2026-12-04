package com.lms.lookup;

import java.util.Optional;
import org.springframework.data.repository.Repository;

public interface LookupRepository extends Repository<Lookup, Long> {
    Optional<Lookup> findByType_TypeCodeAndCode(String typeCode, String code);
}
