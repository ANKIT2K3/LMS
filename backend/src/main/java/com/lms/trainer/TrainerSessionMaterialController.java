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

import com.lms.session.SessionMaterialResponse;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/trainer/sessions/{sessionId}/materials")
public class TrainerSessionMaterialController {
    private final TrainerSessionMaterialService service;
    private final CurrentTrainer currentTrainer;

    public TrainerSessionMaterialController(TrainerSessionMaterialService service, CurrentTrainer currentTrainer) {
        this.service = service;
        this.currentTrainer = currentTrainer;
    }

    @PostMapping
    public ResponseEntity<SessionMaterialResponse> add(@PathVariable Long sessionId,
                                                       @Valid @RequestBody MaterialRequest request,
                                                       Authentication authentication) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(service.add(currentTrainer.require(authentication), sessionId, request));
    }

    @GetMapping
    public List<SessionMaterialResponse> list(@PathVariable Long sessionId, Authentication authentication) {
        return service.list(currentTrainer.require(authentication), sessionId);
    }

    @PutMapping("/{materialId}")
    public SessionMaterialResponse update(@PathVariable Long sessionId, @PathVariable Long materialId,
                                          @Valid @RequestBody MaterialRequest request, Authentication authentication) {
        return service.update(currentTrainer.require(authentication), sessionId, materialId, request);
    }

    @DeleteMapping("/{materialId}")
    public ResponseEntity<Void> delete(@PathVariable Long sessionId, @PathVariable Long materialId,
                                       Authentication authentication) {
        service.delete(currentTrainer.require(authentication), sessionId, materialId);
        return ResponseEntity.noContent().build();
    }
}