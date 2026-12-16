package com.lms.auth;

import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/** Provision credentials on the existing Flyway demo profiles, only in dev. */
@Component
@Profile("dev")
@RequiredArgsConstructor
public class DevDataSeeder implements ApplicationRunner {
    private final UserRepo users;
    private final PasswordEncoder passwordEncoder;

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        for (String email : List.of("ananya@example.com", "arjun@example.com",
                "priya@example.com", "karan@example.com", "rahul@example.com", "sohel@example.com",
                "sneha@example.com", "amit@example.com", "pooja@example.com",
                "nikhil@example.com", "divya@example.com")) {
            users.findByEmail(email).filter(user -> user.getPassword() == null).ifPresent(user -> {
                user.setPassword(passwordEncoder.encode(email));
                users.save(user);
            });
        }
    }
}
