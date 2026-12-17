package com.lms.trainer;

import com.lms.auth.User;
import java.util.Collection;
import java.util.List;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.Repository;
import org.springframework.data.repository.query.Param;

/** Read-only lookups of learner accounts so a trainer can pick who to assign a course to. */
public interface LearnerDirectoryRepository extends Repository<User, Long> {

    @Query("""
            SELECT u FROM User u JOIN u.roles r
            WHERE r.code = 'LEARNER' AND u.active = true
              AND (LOWER(u.fullName) LIKE :pattern ESCAPE '!' OR LOWER(u.email) LIKE :pattern ESCAPE '!')
            ORDER BY u.fullName, u.id
            """)
    List<User> searchActiveLearners(@Param("pattern") String pattern, Pageable pageable);

    @Query("""
            SELECT u FROM User u JOIN u.roles r
            WHERE u.id IN :ids AND u.active = true AND r.code = 'LEARNER'
            """)
    List<User> findActiveLearnersByIds(@Param("ids") Collection<Long> ids);
}
