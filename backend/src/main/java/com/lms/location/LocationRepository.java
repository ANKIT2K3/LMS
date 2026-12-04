package com.lms.location;

import java.util.List;
import java.util.Optional;
import org.springframework.data.repository.Repository;

public interface LocationRepository extends Repository<Location, Long> {
    List<Location> findByActiveTrueOrderByCityNameAscNameAsc();

    Optional<Location> findByIdAndActiveTrue(Long id);
}
