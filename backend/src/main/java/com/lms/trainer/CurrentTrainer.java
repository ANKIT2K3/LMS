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
        User user = principal.getAccount();
        if (!Role.TRAINER.name().equals(user.getRole().getCode())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Trainer access required");
        }
        return user;
    }
}
