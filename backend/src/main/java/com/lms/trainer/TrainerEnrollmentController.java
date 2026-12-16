package com.lms.trainer;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.lms.enrollment.EnrollmentResponse;
import com.lms.enrollment.ProgressStatus;

import jakarta.validation.Valid;

/** Assign courses to learners and track completion. */
@RestController
@RequestMapping("/api/trainer")
public class TrainerEnrollmentController {
    private final TrainerEnrollmentService service;
    private final CurrentTrainer currentTrainer;

    public TrainerEnrollmentController(TrainerEnrollmentService service, CurrentTrainer currentTrainer) {
        this.service = service;
        this.currentTrainer = currentTrainer;
    }

    /** Learners the trainer can pick from when assigning a course. */
    @GetMapping("/learners")
    public List<LearnerResponse> learners(@RequestParam(required = false) String search,
                                          Authentication authentication) {
        currentTrainer.require(authentication);
        return service.searchLearners(search);
    }

    @PostMapping("/courses/{courseId}/enrollments")
    public AssignmentResult assign(@PathVariable Long courseId, @Valid @RequestBody AssignRequest request,
                                   Authentication authentication) {
        return service.assign(currentTrainer.require(authentication), courseId, request.learnerIds());
    }

    @GetMapping("/courses/{courseId}/enrollments")
    public List<EnrollmentResponse> forCourse(@PathVariable Long courseId, Authentication authentication) {
        return service.forCourse(currentTrainer.require(authentication), courseId);
    }

   @GetMapping("/enrollments")
    public List<EnrollmentResponse> progress(@RequestParam(required = false) Long courseId,
                                             @RequestParam(required = false) Long eventId,
                                             @RequestParam(required = false) ProgressStatus status,
                                             Authentication authentication) {
        return service.progress(currentTrainer.require(authentication), courseId, eventId, status);
    }

    @PatchMapping("/enrollments/{enrollmentId}/progress")
    public EnrollmentResponse updateProgress(@PathVariable Long enrollmentId,
                                             @Valid @RequestBody ProgressRequest request,
                                             Authentication authentication) {
        return service.updateProgress(currentTrainer.require(authentication), enrollmentId, request.status());
    }

    @DeleteMapping("/enrollments/{enrollmentId}")
    public ResponseEntity<Void> unassign(@PathVariable Long enrollmentId, Authentication authentication) {
        service.unassign(currentTrainer.require(authentication), enrollmentId);
        return ResponseEntity.noContent().build();
    }
        @PostMapping("/events/{eventId}/enrollments")
    public AssignmentResult assignToEvent(@PathVariable Long eventId, @Valid @RequestBody AssignRequest request,
                                          Authentication authentication) {
        return service.assignToEvent(currentTrainer.require(authentication), eventId, request.learnerIds());
    }

    @GetMapping("/events/{eventId}/enrollments")
    public List<EnrollmentResponse> forEvent(@PathVariable Long eventId, Authentication authentication) {
        return service.forEvent(currentTrainer.require(authentication), eventId);
    }
}
