package com.lms.auth;


import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/learner")
public class LearnerController {
    @GetMapping("/dashboard")
    public String dashboard(Authentication auth) {
        return "Welcome Learner: " + auth.getName();
    }
}