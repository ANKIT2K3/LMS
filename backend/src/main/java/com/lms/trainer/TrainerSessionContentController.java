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
import org.springframework.web.bind.annotation.RestController;

import com.lms.session.SessionContentResponse;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/trainer/sessions/{sessionId}/contents")
public class TrainerSessionContentController {
    private final TrainerSessionContentService service;
    private final CurrentTrainer currentTrainer;

    public TrainerSessionContentController(TrainerSessionContentService service, CurrentTrainer currentTrainer) {
        this.service = service;
        this.currentTrainer = currentTrainer;
    }

    @PostMapping
    public ResponseEntity<SessionContentResponse> add(@PathVariable Long sessionId,
                                                      @Valid @RequestBody ContentRequest request,
                                                      Authentication authentication) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(service.add(currentTrainer.require(authentication), sessionId, request));
    }

    @GetMapping
    public List<SessionContentResponse> list(@PathVariable Long sessionId, Authentication authentication) {
        return service.list(currentTrainer.require(authentication), sessionId);
    }

    @PutMapping("/{contentId}")
    public SessionContentResponse update(@PathVariable Long sessionId, @PathVariable Long contentId,
                                         @Valid @RequestBody ContentRequest request, Authentication authentication) {
        return service.update(currentTrainer.require(authentication), sessionId, contentId, request);
    }

    @DeleteMapping("/{contentId}")
    public ResponseEntity<Void> delete(@PathVariable Long sessionId, @PathVariable Long contentId,
                                       Authentication authentication) {
        service.delete(currentTrainer.require(authentication), sessionId, contentId);
        return ResponseEntity.noContent().build();
    }
}
