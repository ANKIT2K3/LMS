package com.lms.course;

import com.lms.common.LikePatterns;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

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
        String modePattern = mode == null ? "%" : mode.name();
        var pageable = PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), MAX_PAGE_SIZE),
                Sort.by("title").ascending().and(Sort.by("id").ascending()));
        return PagedResponse.of(courses.searchPublished(modePattern, LikePatterns.contains(search), pageable)
                .map(CourseResponse::from));
    }

    @Transactional(readOnly = true)
    public CourseResponse get(Long id) {
        return courses.findByIdAndStatus_Code(id, CourseStatus.PUBLISHED.name())
                .map(CourseResponse::from)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Course not found"));
    }
}
