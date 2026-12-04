-- Demo data for the trainer dashboard: one online course with recorded lessons, and two assignments.
DO $$
DECLARE
    v_trainer_id BIGINT := (SELECT user_id FROM users WHERE email = 'trainer@example.com');
    v_learner_id BIGINT := (SELECT user_id FROM users WHERE email = 'rahul@example.com');
    v_java_id BIGINT := (SELECT course_id FROM courses WHERE title = 'Java Basics' ORDER BY course_id LIMIT 1);
    v_online_mode BIGINT := (
        SELECT lookup_id FROM lookups JOIN lookup_types USING (lookup_type_id)
        WHERE type_code = 'TRAINING_MODE' AND lookup_code = 'ONLINE'
    );
    v_published BIGINT := (
        SELECT lookup_id FROM lookups JOIN lookup_types USING (lookup_type_id)
        WHERE type_code = 'COURSE_STATUS' AND lookup_code = 'PUBLISHED'
    );
    v_not_started BIGINT := (
        SELECT lookup_id FROM lookups JOIN lookup_types USING (lookup_type_id)
        WHERE type_code = 'PROGRESS_STATUS' AND lookup_code = 'NOT_STARTED'
    );
    v_in_progress BIGINT := (
        SELECT lookup_id FROM lookups JOIN lookup_types USING (lookup_type_id)
        WHERE type_code = 'PROGRESS_STATUS' AND lookup_code = 'IN_PROGRESS'
    );
    v_completed BIGINT := (
        SELECT lookup_id FROM lookups JOIN lookup_types USING (lookup_type_id)
        WHERE type_code = 'PROGRESS_STATUS' AND lookup_code = 'COMPLETED'
    );
    v_online_course_id BIGINT;
BEGIN
    IF v_trainer_id IS NULL OR v_learner_id IS NULL OR v_java_id IS NULL THEN
        RETURN;
    END IF;

    INSERT INTO courses (
        trainer_id, title, description, training_mode_id, duration_hours, status_id, progress_status_id
    ) VALUES (
        v_trainer_id, 'Spring Boot Essentials', 'Self-paced recorded course on Spring Boot',
        v_online_mode, 6.00, v_published, v_not_started
    ) RETURNING course_id INTO v_online_course_id;

    INSERT INTO course_contents (course_id, title, content_url, duration_minutes, sequence_no) VALUES
        (v_online_course_id, 'Introduction to Spring Boot', 'https://example.com/videos/spring-boot-intro', 25, 1),
        (v_online_course_id, 'Building REST APIs', 'https://example.com/videos/spring-boot-rest', 40, 2);

    INSERT INTO enrollments (course_id, learner_id, assigned_by, progress_status_id) VALUES
        (v_java_id, v_learner_id, v_trainer_id, v_in_progress),
        (v_online_course_id, v_learner_id, v_trainer_id, v_completed);
END;
$$;
