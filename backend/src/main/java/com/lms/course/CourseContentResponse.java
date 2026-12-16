package com.lms.course;

public record CourseContentResponse(Long id, Long courseId, String title, String contentUrl,
                                    Integer durationMinutes, Integer sequenceNo) {
    public static CourseContentResponse from(CourseContent c) {
        return new CourseContentResponse(c.getId(), c.getCourse().getId(), c.getTitle(), c.getContentUrl(),
                c.getDurationMinutes(), c.getSequenceNo());
    }
}
