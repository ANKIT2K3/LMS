// package com.lms.trainer;

// import com.lms.auth.UserAccount;
// import com.lms.auth.UserAccountRepository;
// import org.springframework.http.HttpStatus;
// import org.springframework.security.core.Authentication;
// import org.springframework.stereotype.Component;
// import org.springframework.web.server.ResponseStatusException;

// /**
//  * Resolves the signed-in user to a TRAINER account. The trainer id always comes from the
//  * authenticated principal (looked up by email) and is never accepted from the request.
//  */
// @Component
// public class CurrentTrainer {
//     private static final String TRAINER_ROLE = "TRAINER";

//     private final UserAccountRepository users;

//     public CurrentTrainer(UserAccountRepository users) {
//         this.users = users;
//     }

//     public UserAccount require(Authentication authentication) {
//         if (authentication == null || !authentication.isAuthenticated()) {
//             throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Sign in required");
//         }
//         UserAccount user = users.findByEmail(authentication.getName())
//                 .orElseThrow(() -> new ResponseStatusException(HttpStatus.FORBIDDEN, "No LMS account for this login"));
//         if (!user.isActive() || !TRAINER_ROLE.equals(user.getRole().getCode())) {
//             throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Trainer access required");
//         }
//         return user;
//     }
// }

package com.lms.trainer;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;

import com.lms.auth.UserAccount;
import com.lms.auth.UserAccountRepository;

@Component
public class CurrentTrainer {

    private static final String TRAINER_ROLE = "TRAINER";

    private final UserAccountRepository users;
    private final String devTrainerEmail;

    public CurrentTrainer(
            UserAccountRepository users,
            @Value("${app.dev.trainer-email:}") String devTrainerEmail) {
        this.users = users;
        this.devTrainerEmail = devTrainerEmail;
    }

    public UserAccount require(Authentication authentication) {

        // Temporary development identity
        if (authentication == null || !authentication.isAuthenticated()
                || "anonymousUser".equals(authentication.getPrincipal())) {

            if (devTrainerEmail == null || devTrainerEmail.isBlank()) {
                throw new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED, "Sign in required");
            }

            return findTrainer(devTrainerEmail);
        }

        return findTrainer(authentication.getName());
    }

    private UserAccount findTrainer(String email) {

        UserAccount user = users.findByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.FORBIDDEN,
                        "No LMS account for this login"));

        if (!user.isActive()
                || !TRAINER_ROLE.equals(user.getRole().getCode())) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Trainer access required");
        }

        return user;
    }
}
