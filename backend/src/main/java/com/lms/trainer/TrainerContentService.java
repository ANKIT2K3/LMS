package com.lms.trainer;

import com.lms.auth.UserAccount;
import com.lms.course.Course;
import com.lms.course.CourseContent;
import com.lms.course.CourseContentRepository;
import com.lms.course.CourseContentResponse;
import com.lms.course.TrainingMode;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

/** Recorded lessons for ONLINE courses. */
@Service
public class TrainerContentService {
    private final CourseContentRepository contents;
    private final CourseAccess access;

    public TrainerContentService(CourseContentRepository contents, CourseAccess access) {
        this.contents = contents;
        this.access = access;
    }

    @Transactional
    public CourseContentResponse add(UserAccount trainer, Long courseId, ContentRequest r) {
        Course course = access.requireEditable(trainer, courseId);
        requireOnline(course);
        CourseContent content = CourseContent.create();
        content.setCourse(course);
        content.setSequenceNo(r.sequenceNo() != null ? r.sequenceNo() : contents.maxSequence(courseId) + 1);
        apply(content, r);
        return CourseContentResponse.from(contents.saveAndFlush(content));
    }

    @Transactional(readOnly = true)
    public List<CourseContentResponse> list(UserAccount trainer, Long courseId) {
        access.requireOwned(trainer, courseId);
        return contents.findByCourse_IdOrderBySequenceNoAscIdAsc(courseId).stream()
                .map(CourseContentResponse::from).toList();
    }

    @Transactional
    public CourseContentResponse update(UserAccount trainer, Long courseId, Long contentId, ContentRequest r) {
        access.requireEditable(trainer, courseId);
        CourseContent content = find(courseId, contentId);
        apply(content, r);
        if (r.sequenceNo() != null) {
            content.setSequenceNo(r.sequenceNo());
        }
        return CourseContentResponse.from(contents.saveAndFlush(content));
    }

    @Transactional
    public void delete(UserAccount trainer, Long courseId, Long contentId) {
        access.requireEditable(trainer, courseId);
        contents.delete(find(courseId, contentId));
    }

    private CourseContent find(Long courseId, Long contentId) {
        return contents.findByIdAndCourse_Id(contentId, courseId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Content not found"));
    }

    private void requireOnline(Course course) {
        if (!TrainingMode.ONLINE.name().equals(course.getTrainingMode().getCode())) {
            throw TrainerCourseService.badRequest("Recorded content can only be added to online courses");
        }
    }

    private void apply(CourseContent content, ContentRequest r) {
        content.setTitle(r.title().trim());
        content.setContentUrl(r.contentUrl().trim());
        content.setDurationMinutes(r.durationMinutes());
    }
}
