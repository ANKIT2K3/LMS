DO $$
DECLARE
    v_trainer_id BIGINT := (SELECT user_id   FROM users   WHERE email = 'ananya@example.com');
    v_rahul_id   BIGINT := (SELECT user_id   FROM users   WHERE email = 'rahul@example.com');
    v_sneha_id   BIGINT := (SELECT user_id   FROM users   WHERE email = 'sneha@example.com');
    v_java_id    BIGINT := (SELECT course_id FROM courses WHERE title = 'Java Basics'             ORDER BY course_id LIMIT 1);
    v_git_id     BIGINT := (SELECT course_id FROM courses WHERE title = 'Git & GitHub Essentials' ORDER BY course_id LIMIT 1);
BEGIN
    IF v_trainer_id IS NULL OR v_rahul_id IS NULL OR v_sneha_id IS NULL
       OR v_java_id IS NULL OR v_git_id IS NULL THEN
        RETURN;
    END IF;

    INSERT INTO course_contents (course_id, title, content_url, duration_minutes, sequence_no) VALUES
        (v_git_id, 'Git Basics & Branching', 'https://example.com/videos/git-basics',  25, 1),
        (v_git_id, 'Merging & Rebasing',     'https://example.com/videos/git-merging', 40, 2);

    INSERT INTO enrollments (course_id, learner_id, assigned_by, progress_status, completed_at) VALUES
        (v_java_id, v_rahul_id, v_trainer_id, 'IN_PROGRESS', NULL),
        (v_git_id,  v_rahul_id, v_trainer_id, 'COMPLETED',   CURRENT_TIMESTAMP),
        (v_java_id, v_sneha_id, v_trainer_id, 'NOT_STARTED', NULL);
END;
$$;