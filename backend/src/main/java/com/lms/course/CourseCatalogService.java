package com.lms.course;

import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.lms.common.LikePatterns;

/** Read-only view of PUBLISHED courses, shared by learners (and trainers browsing the catalogue). */
@Service
public class CourseCatalogService {
    private static final int MAX_PAGE_SIZE = 50;

    private final CourseRepository courses;

    public CourseCatalogService(CourseRepository courses) {
        this.courses = courses;
    }

    @Transactional(readOnly = true)
    public PagedResponse<CourseResponse> search(String search, TrainingMode mode, int page, int size) {
    var pageable = PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), MAX_PAGE_SIZE),
            Sort.by("title").ascending().and(Sort.by("id").ascending()));
    String pattern = LikePatterns.contains(search);
    var found = mode == null
            ? courses.searchPublished(pattern, pageable)
            : courses.searchPublishedByMode(mode, pattern, pageable);
    return PagedResponse.of(found.map(CourseResponse::from));
}

    @Transactional(readOnly = true)
    public CourseResponse get(Long id) {
        return courses.findByIdAndStatus(id, CourseStatus.PUBLISHED)
                .map(CourseResponse::from)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Course not found"));
    }
}
