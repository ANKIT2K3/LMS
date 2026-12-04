package com.lms.trainer;

import com.lms.session.SessionResponse;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** Offline classes: venue, date and time chosen by the trainer. */
@RestController
@RequestMapping("/api/trainer")
public class TrainerSessionController {
    private final TrainerScheduleService service;
    private final CurrentTrainer currentTrainer;

    public TrainerSessionController(TrainerScheduleService service, CurrentTrainer currentTrainer) {
        this.service = service;
        this.currentTrainer = currentTrainer;
    }

    @PostMapping("/courses/{courseId}/sessions")
    public ResponseEntity<SessionResponse> schedule(@PathVariable Long courseId,
                                                    @Valid @RequestBody SessionRequest request,
                                                    Authentication authentication) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(service.schedule(currentTrainer.require(authentication), courseId, request));
    }

    @GetMapping("/courses/{courseId}/sessions")
    public List<SessionResponse> forCourse(@PathVariable Long courseId, Authentication authentication) {
        return service.forCourse(currentTrainer.require(authentication), courseId);
    }

    @GetMapping("/sessions")
    public List<SessionResponse> mine(@RequestParam(defaultValue = "false") boolean upcoming,
                                      Authentication authentication) {
        return service.mine(currentTrainer.require(authentication), upcoming);
    }

    @PutMapping("/sessions/{sessionId}")
    public SessionResponse update(@PathVariable Long sessionId, @Valid @RequestBody SessionRequest request,
                                  Authentication authentication) {
        return service.update(currentTrainer.require(authentication), sessionId, request);
    }

    @PostMapping("/sessions/{sessionId}/cancel")
    public SessionResponse cancel(@PathVariable Long sessionId, @Valid @RequestBody CancelSessionRequest request,
                                  Authentication authentication) {
        return service.cancel(currentTrainer.require(authentication), sessionId, request.reason());
    }

    @PostMapping("/sessions/{sessionId}/complete")
    public SessionResponse complete(@PathVariable Long sessionId, Authentication authentication) {
        return service.complete(currentTrainer.require(authentication), sessionId);
    }
}
