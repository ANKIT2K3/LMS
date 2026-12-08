package com.lms.auth;



import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/trainer")
public class TrainerController {
    @GetMapping("/dashboard")
    public String dashboard(Authentication auth) {
        return "Welcome Trainer: " + auth.getName();
    }
}