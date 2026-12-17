package com.lms.auth;

import jakarta.persistence.LockModeType;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.security.core.userdetails.UsernameNotFoundException;

public interface UserRepo extends JpaRepository<User, Long> {

    Optional<User> findByEmail(String email);

    @Query("SELECT u.email FROM User u WHERE LOWER(u.email) = LOWER(:email)")
    List<String> findMatchingEmails(@Param("email") String email);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT u FROM User u WHERE u.email = :email")
    Optional<User> findByEmailForUpdate(@Param("email") String email);

    default String resolveEmail(String email) {
        List<String> matches = findMatchingEmails(email);
        if (matches.contains(email)) return email;
        if (matches.size() == 1) return matches.getFirst();
        if (matches.isEmpty()) return email.toLowerCase(Locale.ROOT);
        throw new UsernameNotFoundException("Use the original email capitalization.");
    }
}
