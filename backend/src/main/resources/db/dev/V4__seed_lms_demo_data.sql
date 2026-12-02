DO $$
DECLARE
    trainer_role_id BIGINT := (SELECT role_id FROM roles WHERE role_code = 'TRAINER');
    learner_role_id BIGINT := (SELECT role_id FROM roles WHERE role_code = 'LEARNER');

    -- Locations
    kolkata_id  BIGINT;
    mumbai_id   BIGINT;
    delhi_id    BIGINT;

    -- Trainers
    t1 BIGINT; t2 BIGINT; t3 BIGINT; t4 BIGINT;

    -- Learners
    l1 BIGINT; l2 BIGINT; l3 BIGINT; l4 BIGINT; l5 BIGINT; l6 BIGINT;

    -- Courses
    c1 BIGINT; c2 BIGINT; c3 BIGINT; c4 BIGINT; c5 BIGINT;
    c6 BIGINT; c7 BIGINT; c8 BIGINT; c9 BIGINT; c10 BIGINT;
BEGIN

    -- -------------------------------------------------------------------------
    -- LOCATIONS
    -- -------------------------------------------------------------------------
    INSERT INTO locations (location_name, address, city_name)
    VALUES ('Kolkata Training Centre', '12 Park Street', 'KOLKATA')
    RETURNING location_id INTO kolkata_id;

    INSERT INTO locations (location_name, address, city_name)
    VALUES ('Mumbai Learning Hub', '5 Nariman Point', 'MUMBAI')
    RETURNING location_id INTO mumbai_id;

    INSERT INTO locations (location_name, address, city_name)
    VALUES ('Delhi Tech Campus', '88 Connaught Place', 'DELHI')
    RETURNING location_id INTO delhi_id;

    -- -------------------------------------------------------------------------
    -- TRAINERS  (4 trainers)
    -- -------------------------------------------------------------------------
    INSERT INTO users (role_id, location_id, employee_code, full_name, email)
    VALUES (trainer_role_id, kolkata_id, 'TRN-001', 'Ananya Sen',   'ananya@example.com')
    RETURNING user_id INTO t1;

    INSERT INTO users (role_id, location_id, employee_code, full_name, email)
    VALUES (trainer_role_id, mumbai_id,  'TRN-002', 'Arjun Roy',    'arjun@example.com')
    RETURNING user_id INTO t2;

    INSERT INTO users (role_id, location_id, employee_code, full_name, email)
    VALUES (trainer_role_id, delhi_id,   'TRN-003', 'Priya Sharma', 'priya@example.com')
    RETURNING user_id INTO t3;

    INSERT INTO users (role_id, location_id, employee_code, full_name, email)
    VALUES (trainer_role_id, mumbai_id,  'TRN-004', 'Karan Mehta',  'karan@example.com')
    RETURNING user_id INTO t4;

    -- -------------------------------------------------------------------------
    -- LEARNERS  (6 learners)
    -- -------------------------------------------------------------------------
    INSERT INTO users (role_id, location_id, employee_code, full_name, email)
    VALUES (learner_role_id, kolkata_id, 'EMP-101', 'Rahul Das',      'rahul@example.com')
    RETURNING user_id INTO l1;

    INSERT INTO users (role_id, location_id, employee_code, full_name, email)
    VALUES (learner_role_id, mumbai_id,  'EMP-102', 'Sneha Patil',    'sneha@example.com')
    RETURNING user_id INTO l2;

    INSERT INTO users (role_id, location_id, employee_code, full_name, email)
    VALUES (learner_role_id, delhi_id,   'EMP-103', 'Amit Verma',     'amit@example.com')
    RETURNING user_id INTO l3;

    INSERT INTO users (role_id, location_id, employee_code, full_name, email)
    VALUES (learner_role_id, kolkata_id, 'EMP-104', 'Pooja Ghosh',    'pooja@example.com')
    RETURNING user_id INTO l4;

    INSERT INTO users (role_id, location_id, employee_code, full_name, email)
    VALUES (learner_role_id, mumbai_id,  'EMP-105', 'Nikhil Joshi',   'nikhil@example.com')
    RETURNING user_id INTO l5;

    INSERT INTO users (role_id, location_id, employee_code, full_name, email)
    VALUES (learner_role_id, delhi_id,   'EMP-106', 'Divya Nair',     'divya@example.com')
    RETURNING user_id INTO l6;

    -- -------------------------------------------------------------------------
    -- COURSES  (5 OFFLINE + 5 ONLINE = 10)
    -- -------------------------------------------------------------------------

    -- C1: OFFLINE - PUBLISHED
    INSERT INTO courses (trainer_id, location_id, title, description, training_mode,
                         start_date, end_date, duration_hours, status, progress_status)
    VALUES (t1, kolkata_id, 'Java Basics', 'Core Java for beginners',
            'OFFLINE', '2026-12-07', '2026-12-11', 15.00, 'PUBLISHED', 'IN_PROGRESS')
    RETURNING course_id INTO c1;

    -- C2: OFFLINE - PUBLISHED
    INSERT INTO courses (trainer_id, location_id, title, description, training_mode,
                         start_date, end_date, duration_hours, status, progress_status)
    VALUES (t2, mumbai_id, 'Spring Boot Fundamentals', 'REST APIs with Spring Boot',
            'OFFLINE', '2026-12-14', '2026-12-18', 20.00, 'PUBLISHED', 'NOT_STARTED')
    RETURNING course_id INTO c2;

    -- C3: OFFLINE - PUBLISHED
    INSERT INTO courses (trainer_id, location_id, title, description, training_mode,
                         start_date, end_date, duration_hours, status, progress_status)
    VALUES (t3, delhi_id, 'Database Design', 'Relational DB design and SQL',
            'OFFLINE', '2026-12-21', '2026-12-24', 12.00, 'PUBLISHED', 'NOT_STARTED')
    RETURNING course_id INTO c3;

    -- C4: OFFLINE - PUBLISHED
    INSERT INTO courses (trainer_id, location_id, title, description, training_mode,
                         start_date, end_date, duration_hours, status, progress_status)
    VALUES (t1, kolkata_id, 'Docker & Kubernetes', 'Container orchestration hands-on',
            'OFFLINE', '2027-01-05', '2027-01-09', 18.00, 'PUBLISHED', 'NOT_STARTED')
    RETURNING course_id INTO c4;

    -- C5: OFFLINE - PUBLISHED
    INSERT INTO courses (trainer_id, location_id, title, description, training_mode,
                         start_date, end_date, duration_hours, status, progress_status)
    VALUES (t4, mumbai_id, 'Agile & Scrum Workshop', 'Scrum ceremonies and practices',
            'OFFLINE', '2026-12-28', '2026-12-29', 8.00, 'PUBLISHED', 'NOT_STARTED')
    RETURNING course_id INTO c5;

    -- C6: ONLINE - PUBLISHED
    INSERT INTO courses (trainer_id, title, description, training_mode,
                         start_date, end_date, duration_hours, status, progress_status)
    VALUES (t2, 'React for Beginners', 'Build UIs with React and hooks',
            'ONLINE', '2026-12-08', '2026-12-12', 10.00, 'PUBLISHED', 'IN_PROGRESS')
    RETURNING course_id INTO c6;

    -- C7: ONLINE - PUBLISHED
    INSERT INTO courses (trainer_id, title, description, training_mode,
                         start_date, end_date, duration_hours, status, progress_status)
    VALUES (t3, 'Python Data Analysis', 'pandas, numpy, and matplotlib',
            'ONLINE', '2026-12-15', '2026-12-19', 15.00, 'PUBLISHED', 'NOT_STARTED')
    RETURNING course_id INTO c7;

    -- C8: ONLINE - PUBLISHED
    INSERT INTO courses (trainer_id, title, description, training_mode,
                         start_date, end_date, duration_hours, status, progress_status)
    VALUES (t1, 'Git & GitHub Essentials', 'Version control workflows',
            'ONLINE', '2026-12-10', '2026-12-11', 6.00, 'PUBLISHED', 'IN_PROGRESS')
    RETURNING course_id INTO c8;

    -- C9: ONLINE - PUBLISHED
    INSERT INTO courses (trainer_id, title, description, training_mode,
                         start_date, end_date, duration_hours, status, progress_status)
    VALUES (t4, 'AWS Cloud Practitioner', 'Intro to AWS core services',
            'ONLINE', '2027-01-12', '2027-01-16', 20.00, 'PUBLISHED', 'NOT_STARTED')
    RETURNING course_id INTO c9;

    -- C10: ONLINE - PUBLISHED
    INSERT INTO courses (trainer_id, title, description, training_mode,
                         start_date, end_date, duration_hours, status, progress_status)
    VALUES (t2, 'TypeScript Deep Dive', 'Advanced TypeScript patterns',
            'ONLINE', '2026-12-22', '2026-12-26', 12.00, 'PUBLISHED', 'NOT_STARTED')
    RETURNING course_id INTO c10;

    -- -------------------------------------------------------------------------
    -- SESSIONS  (2 sessions per course = 20 sessions)
    -- -------------------------------------------------------------------------

    -- C1 sessions (OFFLINE - Kolkata)
    INSERT INTO sessions (course_id, trainer_id, title, venue, start_at, end_at, capacity, status)
    VALUES
        (c1, t1, 'Java Basics - Day 1', 'Room 101',
         '2026-12-07 10:00+05:30', '2026-12-07 13:00+05:30', 30, 'COMPLETED'),
        (c1, t1, 'Java Basics - Day 2', 'Room 101',
         '2026-12-08 10:00+05:30', '2026-12-08 13:00+05:30', 30, 'SCHEDULED');

    -- C2 sessions (OFFLINE - Mumbai)
    INSERT INTO sessions (course_id, trainer_id, title, venue, start_at, end_at, capacity, status)
    VALUES
        (c2, t2, 'Spring Boot - Day 1', 'Lab A',
         '2026-12-14 09:30+05:30', '2026-12-14 12:30+05:30', 25, 'SCHEDULED'),
        (c2, t2, 'Spring Boot - Day 2', 'Lab A',
         '2026-12-15 09:30+05:30', '2026-12-15 12:30+05:30', 25, 'SCHEDULED');

    -- C3 sessions (OFFLINE - Delhi)
    INSERT INTO sessions (course_id, trainer_id, title, venue, start_at, end_at, capacity, status)
    VALUES
        (c3, t3, 'DB Design - Session 1', 'Conference Room B',
         '2026-12-21 10:00+05:30', '2026-12-21 13:00+05:30', 20, 'SCHEDULED'),
        (c3, t3, 'DB Design - Session 2', 'Conference Room B',
         '2026-12-22 10:00+05:30', '2026-12-22 13:00+05:30', 20, 'SCHEDULED');

    -- C4 sessions (OFFLINE - Kolkata - DRAFT course, sessions SCHEDULED)
    INSERT INTO sessions (course_id, trainer_id, title, venue, start_at, end_at, capacity, status)
    VALUES
        (c4, t1, 'Docker Intro', 'Lab 2',
         '2027-01-05 10:00+05:30', '2027-01-05 13:00+05:30', 20, 'SCHEDULED'),
        (c4, t1, 'Kubernetes Basics', 'Lab 2',
         '2027-01-06 10:00+05:30', '2027-01-06 13:00+05:30', 20, 'SCHEDULED');

    -- C5 sessions (OFFLINE - Mumbai)
    INSERT INTO sessions (course_id, trainer_id, title, venue, start_at, end_at, capacity, status)
    VALUES
        (c5, t4, 'Agile Workshop - Morning', 'Hall 3',
         '2026-12-28 09:00+05:30', '2026-12-28 13:00+05:30', 40, 'SCHEDULED'),
        (c5, t4, 'Agile Workshop - Afternoon', 'Hall 3',
         '2026-12-28 14:00+05:30', '2026-12-28 17:00+05:30', 40, 'SCHEDULED');

    -- C6 sessions (ONLINE)
    INSERT INTO sessions (course_id, trainer_id, title, venue, start_at, end_at, capacity, status)
    VALUES
        (c6, t2, 'React - Components & Props', NULL,
         '2026-12-08 11:00+05:30', '2026-12-08 13:00+05:30', 50, 'COMPLETED'),
        (c6, t2, 'React - State & Hooks', NULL,
         '2026-12-09 11:00+05:30', '2026-12-09 13:00+05:30', 50, 'SCHEDULED');

    -- C7 sessions (ONLINE)
    INSERT INTO sessions (course_id, trainer_id, title, venue, start_at, end_at, capacity, status)
    VALUES
        (c7, t3, 'Python - pandas Basics', NULL,
         '2026-12-15 10:00+05:30', '2026-12-15 12:00+05:30', 60, 'SCHEDULED'),
        (c7, t3, 'Python - Data Visualisation', NULL,
         '2026-12-16 10:00+05:30', '2026-12-16 12:00+05:30', 60, 'SCHEDULED');

    -- C8 sessions (ONLINE)
    INSERT INTO sessions (course_id, trainer_id, title, venue, start_at, end_at, capacity, status)
    VALUES
        (c8, t1, 'Git Workflow - Branching', NULL,
         '2026-12-10 15:00+05:30', '2026-12-10 17:00+05:30', 50, 'COMPLETED'),
        (c8, t1, 'Git Workflow - Pull Requests', NULL,
         '2026-12-11 15:00+05:30', '2026-12-11 17:00+05:30', 50, 'SCHEDULED');

    -- C9 sessions (ONLINE - DRAFT course)
    INSERT INTO sessions (course_id, trainer_id, title, venue, start_at, end_at, capacity, status)
    VALUES
        (c9, t4, 'AWS - IAM & EC2', NULL,
         '2027-01-12 10:00+05:30', '2027-01-12 12:00+05:30', 80, 'SCHEDULED'),
        (c9, t4, 'AWS - S3 & RDS', NULL,
         '2027-01-13 10:00+05:30', '2027-01-13 12:00+05:30', 80, 'SCHEDULED');

    -- C10 sessions (ONLINE)
    INSERT INTO sessions (course_id, trainer_id, title, venue, start_at, end_at, capacity, status)
    VALUES
        (c10, t2, 'TypeScript - Generics', NULL,
         '2026-12-22 11:00+05:30', '2026-12-22 13:00+05:30', 50, 'SCHEDULED'),
        (c10, t2, 'TypeScript - Decorators', NULL,
         '2026-12-23 11:00+05:30', '2026-12-23 13:00+05:30', 50, 'SCHEDULED');

END;
$$;
