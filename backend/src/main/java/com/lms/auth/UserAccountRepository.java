package com.lms.auth;

import java.util.Optional;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.repository.Repository;

public interface UserAccountRepository extends Repository<UserAccount, Long> {
    @EntityGraph(attributePaths = "role")
    Optional<UserAccount> findByEmail(String email);
}
