package com.lms.trainer;

import com.lms.auth.LmsUserDetails;
import com.lms.auth.Role;
import com.lms.auth.User;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;

@Component
public class CurrentTrainer {
    public User require(Authentication authentication) {
        if (authentication == null || !(authentication.getPrincipal() instanceof LmsUserDetails principal)) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Sign in required");
        }
        if (principal.getActiveRole() != Role.TRAINER) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Trainer access required");
        }
        return principal.getAccount();
    }
}
