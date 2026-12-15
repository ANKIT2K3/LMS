package com.lms.feedback;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;

import com.lms.auth.UserAccount;
import com.lms.auth.UserAccountRepository;

/** Resolves the acting user to an active LEARNER account (development: app.dev.learner-email). */
@Component
public class CurrentLearner {
    private static final String LEARNER_ROLE = "LEARNER";

    private final UserAccountRepository users;
    private final String devLearnerEmail;

    public CurrentLearner(UserAccountRepository users, @Value("${app.dev.learner-email:}") String devLearnerEmail) {
        this.users = users;
        this.devLearnerEmail = devLearnerEmail;
    }

    public UserAccount require(Authentication authentication) {
        if (authentication == null || !authentication.isAuthenticated()
                || "anonymousUser".equals(authentication.getPrincipal())) {
            if (devLearnerEmail == null || devLearnerEmail.isBlank()) {
                throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Sign in required");
            }
            return find(devLearnerEmail);
        }
        return find(authentication.getName());
    }

    private UserAccount find(String email) {
        UserAccount user = users.findByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.FORBIDDEN, "No LMS account for this login"));
        if (!user.isActive() || !LEARNER_ROLE.equals(user.getRole().getCode())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Learner access required");
        }
        return user;
    }
}
