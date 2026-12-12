package com.lms.auth;

import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;

/**
 * Registers the Flyway-seeded demo users into user_table so they can log in.
 *
 * Password convention: same as the email address.
 * e.g.  sohel@example.com / sohel@example.com
 *
 * Runs only in the "dev" profile, after Flyway migrations are complete.
 * Safe to re-run: AuthService silently skips already-registered users.
 */
@Component
@Profile("dev")
public class DevDataSeeder implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(DevDataSeeder.class);

    private final AuthService authService;

    public DevDataSeeder(AuthService authService) {
        this.authService = authService;
    }

    @Override
    public void run(ApplicationArguments args) {
        log.info("DevDataSeeder: registering demo users...");

        List<SeedUser> users = List.of(
            // Trainers
            new SeedUser("Ananya Sen",    "ananya@example.com", Role.TRAINER),
            new SeedUser("Arjun Roy",     "arjun@example.com",  Role.TRAINER),
            new SeedUser("Priya Sharma",  "priya@example.com",  Role.TRAINER),
            new SeedUser("Karan Mehta",   "karan@example.com",  Role.TRAINER),
            // Learners
            new SeedUser("Sohel Datta",     "sohel@example.com",  Role.LEARNER),
            new SeedUser("Sneha Patil",   "sneha@example.com",  Role.LEARNER),
            new SeedUser("Amit Verma",    "amit@example.com",   Role.LEARNER),
            new SeedUser("Pooja Ghosh",   "pooja@example.com",  Role.LEARNER),
            new SeedUser("Nikhil Joshi",  "nikhil@example.com", Role.LEARNER),
            new SeedUser("Divya Nair",    "divya@example.com",  Role.LEARNER)
        );

        int registered = 0;
        for (SeedUser u : users) {
            try {
                RegisterRequest req = new RegisterRequest();
                req.setFullName(u.fullName());
                req.setEmail(u.email());
                req.setPassword(u.email());   // password = email
                req.setRole(u.role());
                authService.register(req);
                registered++;
            } catch (IllegalArgumentException e) {
                // "already registered as X" — skip quietly
                log.debug("DevDataSeeder: skipped {} ({})", u.email(), e.getMessage());
            }
        }

        log.info("DevDataSeeder: done — {} user(s) registered, {} already existed.",
                 registered, users.size() - registered);
    }

    private record SeedUser(String fullName, String email, Role role) {}
}
