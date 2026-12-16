package com.lms.trainer;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.lms.course.TrainingMode;
import com.lms.session.SessionResponse;
import com.lms.session.SessionScope;

import jakarta.validation.Valid;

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
    public List<SessionResponse> mine(@RequestParam(required = false) SessionScope scope,
                                      @RequestParam(required = false) Boolean upcoming,
                                      @RequestParam(required = false) Long courseId,
                                      @RequestParam(required = false) TrainingMode mode,
                                      Authentication authentication) {
        SessionScope effective = scope != null ? scope
                : Boolean.TRUE.equals(upcoming) ? SessionScope.UPCOMING : SessionScope.ALL;
        return service.mine(currentTrainer.require(authentication), effective, courseId, mode);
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
        /** Events assigned to this trainer (standalone sessions; trainers cannot create them). */
    @GetMapping("/events")
    public List<SessionResponse> events(Authentication authentication) {
        return service.events(currentTrainer.require(authentication));
    }

    @GetMapping("/events/{eventId}")
    public SessionResponse event(@PathVariable Long eventId, Authentication authentication) {
        return service.event(currentTrainer.require(authentication), eventId);
    }
    @PostMapping("/sessions/{sessionId}/start")
    public SessionResponse start(@PathVariable Long sessionId, Authentication authentication) {
     return service.start(currentTrainer.require(authentication), sessionId);
    }
        @GetMapping("/sessions/{sessionId}")
    public SessionResponse get(@PathVariable Long sessionId, Authentication authentication) {
        return service.get(currentTrainer.require(authentication), sessionId);
    }

    @DeleteMapping("/sessions/{sessionId}")
    public ResponseEntity<Void> delete(@PathVariable Long sessionId, Authentication authentication) {
        service.delete(currentTrainer.require(authentication), sessionId);
        return ResponseEntity.noContent().build();
    }

    /** Create a standalone event (a session that belongs to no cohort). Same body as a cohort session. */
    @PostMapping("/events")
    public ResponseEntity<SessionResponse> createEvent(@Valid @RequestBody SessionRequest request,
                                                       Authentication authentication) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(service.createEvent(currentTrainer.require(authentication), request));
    }
}
