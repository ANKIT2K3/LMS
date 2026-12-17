package com.lms.learner;

import com.lms.course.CourseDetailRow;
import com.lms.course.CourseRepository;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class LearnerCatalogService {

    private final CourseRepository courses;

    public LearnerCatalogService(CourseRepository courses) {
        this.courses = courses;
    }

    @Transactional(readOnly = true)
    public List<CourseSummary> listAllCourses() {
        return courses.findAllCourses().stream()
                .map(LearnerCatalogService::toSummary)
                .toList();
    }

    @Transactional(readOnly = true)
    public CourseSummary getCourseById(Long courseId) {
        return courses.findCourseById(courseId)
                .map(LearnerCatalogService::toSummary)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Course not found"));
    }

    static CourseSummary toSummary(CourseDetailRow r) {
        TrainerInfo trainer = new TrainerInfo(r.getTrainer_id(), r.getTrainer_name(), r.getTrainer_email());
        LocationInfo location = r.getLocation_id() == null ? null
                : new LocationInfo(r.getLocation_id(), r.getLocation_name(), r.getCity_name());
        long confirmed = r.getConfirmed_registrations();
        Integer capacity = r.getCapacity();
        return new CourseSummary(
                r.getCourse_id(), r.getTitle(), r.getDescription(),
                r.getTraining_mode(), r.getStart_date(), r.getEnd_date(),
                r.getDuration_hours(), r.getStatus(), r.getProgress_status(),
                trainer, location, capacity, confirmed, capacity == null ? null : Math.max(0L, capacity - confirmed));
    }

    public record TrainerInfo(Long id, String name, String email) {}

    public record LocationInfo(Long id, String name, String city) {}

    public record CourseSummary(
            Long id,
            String title,
            String description,
            String trainingMode,
            LocalDate startDate,
            LocalDate endDate,
            BigDecimal durationHours,
            String status,
            String progressStatus,
            TrainerInfo trainer,
            LocationInfo location,
            Integer capacity,
            long confirmedRegistrations,
            Long remainingSeats) {}
}
