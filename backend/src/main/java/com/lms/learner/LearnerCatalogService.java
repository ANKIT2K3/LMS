package com.lms.learner;

import com.lms.course.CourseRepository;
import java.time.LocalDate;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class LearnerCatalogService {
    private final CourseRepository courses;

    public LearnerCatalogService(CourseRepository courses) {
        this.courses = courses;
    }

    @Transactional(readOnly = true)
    public List<CourseSummary> listAllCourses() {
        return courses.findAllCourses().stream()
                .map(course -> new CourseSummary(
                        course.getId(),
                        course.getTitle(),
                        course.getDescription(),
                        course.getTrainingMode(),
                        course.getStartDate(),
                        course.getEndDate(),
                        course.getDurationHours(),
                        course.getStatus(),
                        course.getProgressStatus()))
                .toList();
    }

    public record CourseSummary(Long id, String title, String description,
                                String trainingMode,
                                LocalDate startDate, LocalDate endDate,
                                java.math.BigDecimal durationHours,
                                String status, String progressStatus) {
    }
}
