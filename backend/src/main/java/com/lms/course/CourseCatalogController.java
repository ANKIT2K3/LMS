package com.lms.course;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** Course catalogue API for the learner frontend. Only PUBLISHED courses are visible. */
@RestController
@RequestMapping("/api/courses")
public class CourseCatalogController {
    private final CourseCatalogService catalog;

    public CourseCatalogController(CourseCatalogService catalog) {
        this.catalog = catalog;
    }

    @GetMapping
    public PagedResponse<CourseResponse> list(@RequestParam(required = false) String search,
                                              @RequestParam(required = false) TrainingMode mode,
                                              @RequestParam(defaultValue = "0") int page,
                                              @RequestParam(defaultValue = "12") int size) {
        return catalog.search(search, mode, page, size);
    }

    @GetMapping("/{id}")
    public CourseResponse get(@PathVariable Long id) {
        return catalog.get(id);
    }
}
