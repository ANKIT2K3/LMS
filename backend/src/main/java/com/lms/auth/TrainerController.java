package com.lms.auth;

import com.lms.trainer.CurrentTrainer;
import com.lms.trainer.DashboardResponse;
import com.lms.trainer.TrainerDashboardService;
import com.lms.trainer.TrainerProfileResponse;

import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** Profile and dashboard of the signed-in trainer. */
@RestController
@RequestMapping("/api/trainer")
public class TrainerController {
    private final TrainerDashboardService service;
    private final CurrentTrainer currentTrainer;

    public TrainerController(TrainerDashboardService service, CurrentTrainer currentTrainer) {
        this.service = service;
        this.currentTrainer = currentTrainer;
    }

    @GetMapping("/profile")
    public TrainerProfileResponse profile(Authentication authentication) {
        return service.profile(currentTrainer.require(authentication));
    }

    @GetMapping("/dashboard")
    public DashboardResponse dashboard(Authentication authentication) {
        return service.dashboard(currentTrainer.require(authentication));
    }
}
