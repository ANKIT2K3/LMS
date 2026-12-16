DO $$
DECLARE
    v_trainer_id BIGINT := (SELECT user_id FROM users WHERE email = 'ananya@example.com');
    v_rahul_id   BIGINT := (SELECT user_id FROM users WHERE email = 'rahul@example.com');
    v_sneha_id   BIGINT := (SELECT user_id FROM users WHERE email = 'sneha@example.com');
    v_kolkata_id BIGINT := (SELECT location_id FROM locations WHERE city_name = 'KOLKATA' ORDER BY location_id LIMIT 1);
    v_java_id    BIGINT;
    v_git_id     BIGINT;
    v_event_id   BIGINT;
BEGIN
    SELECT course_id INTO v_java_id FROM courses
     WHERE title = 'Java Basics' AND trainer_id = v_trainer_id ORDER BY course_id LIMIT 1;

    IF v_trainer_id IS NULL OR v_rahul_id IS NULL OR v_sneha_id IS NULL
       OR v_kolkata_id IS NULL OR v_java_id IS NULL THEN
        RAISE NOTICE 'V6 skipped: V4 reference data (users, Kolkata location, Java Basics) not found';
        RETURN;
    END IF;

    -- Online cohort with recorded lessons (V4 has no online cohorts)
    SELECT course_id INTO v_git_id FROM courses
     WHERE title = 'Git & GitHub Essentials' AND trainer_id = v_trainer_id ORDER BY course_id LIMIT 1;
    IF v_git_id IS NULL THEN
        INSERT INTO courses (trainer_id, location_id, title, description, training_mode,
                             start_date, end_date, duration_hours, status, progress_status)
        VALUES (v_trainer_id, NULL, 'Git & GitHub Essentials',
                'Version control with Git and collaboration on GitHub - recorded lessons',
                'ONLINE', '2026-12-10', '2026-12-18', 6.00, 'PUBLISHED', 'IN_PROGRESS')
        RETURNING course_id INTO v_git_id;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM course_contents WHERE course_id = v_git_id) THEN
        INSERT INTO course_contents (course_id, title, content_url, duration_minutes, sequence_no) VALUES
            (v_git_id, 'Git Basics & Branching', 'https://example.com/videos/git-basics',  25, 1),
            (v_git_id, 'Merging & Rebasing',     'https://example.com/videos/git-merging', 40, 2);
    END IF;

    -- Cohort enrollments
    INSERT INTO enrollments (course_id, learner_id, assigned_by, progress_status, completed_at) VALUES
        (v_java_id, v_rahul_id, v_trainer_id, 'IN_PROGRESS', NULL),
        (v_git_id,  v_rahul_id, v_trainer_id, 'COMPLETED',   CURRENT_TIMESTAMP),
        (v_java_id, v_sneha_id, v_trainer_id, 'NOT_STARTED', NULL)
    ON CONFLICT (learner_id, course_id) DO NOTHING;

    -- One standalone event owned by this trainer, plus one event enrollment
    SELECT session_id INTO v_event_id FROM sessions
     WHERE course_id IS NULL AND trainer_id = v_trainer_id
       AND title = 'Git Branching Strategies Workshop' LIMIT 1;
    IF v_event_id IS NULL THEN
        INSERT INTO sessions (course_id, trainer_id, location_id, title, description, training_mode, venue,
                              start_at, end_at, capacity, duration_hours, progress_status, status)
        VALUES (NULL, v_trainer_id, v_kolkata_id, 'Git Branching Strategies Workshop',
                'One-day hands-on workshop on trunk-based development and GitFlow',
                'OFFLINE', 'Room 102', '2027-01-20 10:00+05:30', '2027-01-20 16:00+05:30',
                20, 6.00, 'NOT_STARTED', 'SCHEDULED')
        RETURNING session_id INTO v_event_id;
    END IF;

    INSERT INTO enrollments (session_id, learner_id, assigned_by, progress_status)
    VALUES (v_event_id, v_sneha_id, v_trainer_id, 'NOT_STARTED')
    ON CONFLICT (learner_id, session_id) DO NOTHING;
END;
$$;