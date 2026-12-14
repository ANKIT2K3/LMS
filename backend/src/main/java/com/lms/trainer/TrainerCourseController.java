package com.lms.trainer;

import java.net.URI;
import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.lms.course.CourseResponse;
import com.lms.course.CourseStatus;

import jakarta.validation.Valid;

/** Required for OFFLINE cohorts, must be empty for ONLINE (enforced in TrainerCourseService). */
@RestController
@RequestMapping({"/api/trainer/cohorts", "/api/trainer/courses"})
public class TrainerCourseController {
    private final TrainerCourseService service;
    private final CurrentTrainer currentTrainer;

    public TrainerCourseController(TrainerCourseService service, CurrentTrainer currentTrainer) {
        this.service = service;
        this.currentTrainer = currentTrainer;
    }

    @PostMapping
    public ResponseEntity<CourseResponse> create(@Valid @RequestBody CourseRequest request,
                                                 Authentication authentication) {
        CourseResponse created = service.create(currentTrainer.require(authentication), request);
        return ResponseEntity.created(URI.create("/api/trainer/courses/" + created.id())).body(created);
    }

    @GetMapping
    public List<CourseResponse> list(@RequestParam(required = false) CourseStatus status,
                                     Authentication authentication) {
        return service.list(currentTrainer.require(authentication), status);
    }

    @GetMapping("/{id}")
    public CourseResponse get(@PathVariable Long id, Authentication authentication) {
        return service.get(currentTrainer.require(authentication), id);
    }

    @PutMapping("/{id}")
    public CourseResponse update(@PathVariable Long id, @Valid @RequestBody CourseRequest request,
                                 Authentication authentication) {
        return service.update(currentTrainer.require(authentication), id, request);
    }

    @PatchMapping("/{id}/status")
    public CourseResponse changeStatus(@PathVariable Long id, @Valid @RequestBody StatusRequest request,
                                       Authentication authentication) {
        return service.changeStatus(currentTrainer.require(authentication), id, request.status());
    }
    @PatchMapping("/{id}/progress")
    public CourseResponse changeProgress(@PathVariable Long id, @Valid @RequestBody ProgressRequest request,Authentication authentication) {
        return service.changeProgress(currentTrainer.require(authentication), id, request.status());
}
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id, Authentication authentication) {
        service.delete(currentTrainer.require(authentication), id);
        return ResponseEntity.noContent().build();
    }
}
