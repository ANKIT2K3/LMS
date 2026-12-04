package com.lms.trainer;

import com.lms.course.CourseContentResponse;
import jakarta.validation.Valid;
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

/** Recorded lessons of the trainer's ONLINE courses. */
@RestController
@RequestMapping("/api/trainer/courses/{courseId}/contents")
public class TrainerContentController {
    private final TrainerContentService service;
    private final CurrentTrainer currentTrainer;

    public TrainerContentController(TrainerContentService service, CurrentTrainer currentTrainer) {
        this.service = service;
        this.currentTrainer = currentTrainer;
    }

    @PostMapping
    public ResponseEntity<CourseContentResponse> add(@PathVariable Long courseId,
                                                     @Valid @RequestBody ContentRequest request,
                                                     Authentication authentication) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(service.add(currentTrainer.require(authentication), courseId, request));
    }

    @GetMapping
    public List<CourseContentResponse> list(@PathVariable Long courseId, Authentication authentication) {
        return service.list(currentTrainer.require(authentication), courseId);
    }

    @PutMapping("/{contentId}")
    public CourseContentResponse update(@PathVariable Long courseId, @PathVariable Long contentId,
                                        @Valid @RequestBody ContentRequest request, Authentication authentication) {
        return service.update(currentTrainer.require(authentication), courseId, contentId, request);
    }

    @DeleteMapping("/{contentId}")
    public ResponseEntity<Void> delete(@PathVariable Long courseId, @PathVariable Long contentId,
                                       Authentication authentication) {
        service.delete(currentTrainer.require(authentication), courseId, contentId);
        return ResponseEntity.noContent().build();
    }
}
