package com.lms.course;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.time.LocalDate;
import lombok.Getter;
import org.hibernate.annotations.Immutable;

@Entity
@Immutable
@Getter
@Table(name = "courses")
public class Course {

    @Id
    @Column(name = "course_id")
    private Long id;

    @Column(nullable = false, length = 200)
    private String title;

    @Column
    private String description;

    @Column(name = "training_mode", nullable = false, length = 20)
    private String trainingMode;

    @Column(name = "start_date")
    private LocalDate startDate;

    @Column(name = "end_date")
    private LocalDate endDate;

    @Column(name = "duration_hours")
    private BigDecimal durationHours;

    @Column(nullable = false, length = 20)
    private String status;

    @Column(name = "progress_status", nullable = false, length = 20)
    private String progressStatus;

    protected Course() {
    }
}
