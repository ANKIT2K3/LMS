DO $$
DECLARE
    trainer_role_id BIGINT := (SELECT role_id FROM roles WHERE role_code = 'TRAINER');
    learner_role_id BIGINT := (SELECT role_id FROM roles WHERE role_code = 'LEARNER');
    offline_mode_id BIGINT := (
        SELECT lookup_id FROM lookups JOIN lookup_types USING (lookup_type_id)
        WHERE type_code = 'TRAINING_MODE' AND lookup_code = 'OFFLINE'
    );
    published_status_id BIGINT := (
        SELECT lookup_id FROM lookups JOIN lookup_types USING (lookup_type_id)
        WHERE type_code = 'COURSE_STATUS' AND lookup_code = 'PUBLISHED'
    );
    in_progress_id BIGINT := (
        SELECT lookup_id FROM lookups JOIN lookup_types USING (lookup_type_id)
        WHERE type_code = 'PROGRESS_STATUS' AND lookup_code = 'IN_PROGRESS'
    );
    scheduled_status_id BIGINT := (
        SELECT lookup_id FROM lookups JOIN lookup_types USING (lookup_type_id)
        WHERE type_code = 'SESSION_STATUS' AND lookup_code = 'SCHEDULED'
    );
    training_centre_id BIGINT;
    main_trainer_id BIGINT;
    supporting_trainer_id BIGINT;
    java_course_id BIGINT;
BEGIN
    INSERT INTO locations (location_name, address, city_name)
    VALUES ('Kolkata Training Centre', '12 Sample Road', 'KOLKATA')
    RETURNING location_id INTO training_centre_id;

    INSERT INTO users (role_id, location_id, employee_code, full_name, email)
    VALUES (trainer_role_id, training_centre_id, 'DEMO-101', 'Ananya Sen', 'trainer@example.com')
    RETURNING user_id INTO main_trainer_id;

    INSERT INTO users (role_id, location_id, employee_code, full_name, email)
    VALUES (trainer_role_id, training_centre_id, 'DEMO-102', 'Arjun Roy', 'supporting.trainer@example.com')
    RETURNING user_id INTO supporting_trainer_id;

    INSERT INTO users (role_id, location_id, employee_code, full_name, email)
    VALUES (learner_role_id, training_centre_id, 'EMP1024', 'Rahul Das', 'rahul@example.com');

    INSERT INTO courses (
        trainer_id, location_id, title, description, training_mode_id, start_date,
        end_date, duration_hours, status_id, progress_status_id
    ) VALUES (
        main_trainer_id, training_centre_id, 'Java Basics', 'Core Java classroom course',
        offline_mode_id, DATE '2026-12-07', DATE '2026-12-11', 15.00, published_status_id, in_progress_id
    ) RETURNING course_id INTO java_course_id;

    INSERT INTO course_supporting_trainers (course_id, trainer_id)
    VALUES (java_course_id, supporting_trainer_id);

    INSERT INTO sessions (course_id, trainer_id, title, venue, start_at, end_at, capacity, status_id)
    VALUES
        (java_course_id, main_trainer_id, 'Java Basics Morning Batch', 'Room 2',
         TIMESTAMPTZ '2026-12-07 10:00+05:30', TIMESTAMPTZ '2026-12-07 13:00+05:30', 30, scheduled_status_id),
        (java_course_id, supporting_trainer_id, 'Java Basics Practice', 'Room 2',
         TIMESTAMPTZ '2026-12-08 10:00+05:30', TIMESTAMPTZ '2026-12-08 13:00+05:30', 30, scheduled_status_id);
END;
$$;
