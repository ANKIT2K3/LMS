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

    -- Learners (unused vars kept for future enrollment seeding)
    l1 BIGINT; l2 BIGINT; l3 BIGINT; l4 BIGINT; l5 BIGINT; l6 BIGINT;

    -- Courses
    c1 BIGINT; c2 BIGINT; c3 BIGINT; c4 BIGINT; c5 BIGINT;
    c6 BIGINT; c7 BIGINT; c8 BIGINT; c9 BIGINT; c10 BIGINT;
BEGIN

    -- -------------------------------------------------------------------------
    -- LOCATIONS — Deloitte India offices
    -- -------------------------------------------------------------------------
    INSERT INTO locations (location_name, address, city_name)
    VALUES ('Deloitte Kolkata', 'Bengal Intelligent Park, Block EP & GP, Sector V, Salt Lake', 'KOLKATA')
    RETURNING location_id INTO kolkata_id;

    INSERT INTO locations (location_name, address, city_name)
    VALUES ('Deloitte Mumbai', 'Indiabulls Finance Centre, Tower 3, Senapati Bapat Marg, Elphinstone Road', 'MUMBAI')
    RETURNING location_id INTO mumbai_id;

    INSERT INTO locations (location_name, address, city_name)
    VALUES ('Deloitte Delhi', 'One India Bulls Centre, Tower 1, Jupiter Mills Compound, 841 Senapati Bapat Marg', 'DELHI')
    RETURNING location_id INTO delhi_id;

    -- Additional Deloitte India locations (not used in courses above but available for future use)
    INSERT INTO locations (location_name, address, city_name)
    VALUES ('Deloitte Bengaluru', 'Prestige Trade Tower, Level 19, 46 Palace Road', 'BENGALURU');

    INSERT INTO locations (location_name, address, city_name)
    VALUES ('Deloitte Hyderabad', 'Deloitte Centre, Hitech City, Madhapur', 'HYDERABAD');

    INSERT INTO locations (location_name, address, city_name)
    VALUES ('Deloitte Pune', 'ICC Trade Tower, B Wing, Senapati Bapat Road', 'PUNE');

    INSERT INTO locations (location_name, address, city_name)
    VALUES ('Deloitte Chennai', 'ASV Ramana Towers, 52 Venkatnarayana Road, T. Nagar', 'CHENNAI');

    INSERT INTO locations (location_name, address, city_name)
    VALUES ('Deloitte Noida', 'Plot No. 7-B, Sector 125, Noida', 'NOIDA');

    INSERT INTO locations (location_name, address, city_name)
    VALUES ('Deloitte Ahmedabad', '19 & 20 Liverpool House, Paldi', 'AHMEDABAD');

    -- -------------------------------------------------------------------------
    -- TRAINERS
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
    -- LEARNERS
    -- -------------------------------------------------------------------------
    INSERT INTO users (role_id, location_id, employee_code, full_name, email)
    VALUES (learner_role_id, kolkata_id, 'EMP-101', 'Rahul Das',    'rahul@example.com')
    RETURNING user_id INTO l1;

    INSERT INTO users (role_id, location_id, employee_code, full_name, email)
    VALUES (learner_role_id, mumbai_id,  'EMP-102', 'Sneha Patil',  'sneha@example.com')
    RETURNING user_id INTO l2;

    INSERT INTO users (role_id, location_id, employee_code, full_name, email)
    VALUES (learner_role_id, delhi_id,   'EMP-103', 'Amit Verma',   'amit@example.com')
    RETURNING user_id INTO l3;

    INSERT INTO users (role_id, location_id, employee_code, full_name, email)
    VALUES (learner_role_id, kolkata_id, 'EMP-104', 'Pooja Ghosh',  'pooja@example.com')
    RETURNING user_id INTO l4;

    INSERT INTO users (role_id, location_id, employee_code, full_name, email)
    VALUES (learner_role_id, mumbai_id,  'EMP-105', 'Nikhil Joshi', 'nikhil@example.com')
    RETURNING user_id INTO l5;

    INSERT INTO users (role_id, location_id, employee_code, full_name, email)
    VALUES (learner_role_id, delhi_id,   'EMP-106', 'Divya Nair',   'divya@example.com')
    RETURNING user_id INTO l6;

    -- -------------------------------------------------------------------------
    -- COURSES
    -- -------------------------------------------------------------------------

    INSERT INTO courses (trainer_id, location_id, title, description, training_mode,
                         start_date, end_date, duration_hours, status, progress_status)
    VALUES (t1, kolkata_id, 'Java Basics', 'Core Java for beginners',
            'OFFLINE', '2026-12-07', '2026-12-11', 15.00, 'PUBLISHED', 'IN_PROGRESS')
    RETURNING course_id INTO c1;

    INSERT INTO courses (trainer_id, location_id, title, description, training_mode,
                         start_date, end_date, duration_hours, status, progress_status)
    VALUES (t2, mumbai_id, 'Spring Boot Fundamentals', 'REST APIs with Spring Boot',
            'OFFLINE', '2026-12-14', '2026-12-18', 20.00, 'PUBLISHED', 'NOT_STARTED')
    RETURNING course_id INTO c2;

    INSERT INTO courses (trainer_id, location_id, title, description, training_mode,
                         start_date, end_date, duration_hours, status, progress_status)
    VALUES (t3, delhi_id, 'Database Design', 'Relational DB design and SQL',
            'OFFLINE', '2026-12-21', '2026-12-24', 12.00, 'PUBLISHED', 'NOT_STARTED')
    RETURNING course_id INTO c3;

    INSERT INTO courses (trainer_id, location_id, title, description, training_mode,
                         start_date, end_date, duration_hours, status, progress_status)
    VALUES (t1, kolkata_id, 'Docker & Kubernetes', 'Container orchestration hands-on',
            'OFFLINE', '2027-01-05', '2027-01-09', 18.00, 'PUBLISHED', 'NOT_STARTED')
    RETURNING course_id INTO c4;

    INSERT INTO courses (trainer_id, location_id, title, description, training_mode,
                         start_date, end_date, duration_hours, status, progress_status)
    VALUES (t4, mumbai_id, 'Agile & Scrum Workshop', 'Scrum ceremonies and practices',
            'OFFLINE', '2026-12-28', '2026-12-30', 8.00, 'PUBLISHED', 'NOT_STARTED')
    RETURNING course_id INTO c5;

    INSERT INTO courses (trainer_id, title, description, training_mode,
                         start_date, end_date, duration_hours, status, progress_status)
    VALUES (t2, 'React for Beginners', 'Build UIs with React and hooks',
            'ONLINE', '2026-12-08', '2026-12-12', 10.00, 'PUBLISHED', 'IN_PROGRESS')
    RETURNING course_id INTO c6;

    INSERT INTO courses (trainer_id, title, description, training_mode,
                         start_date, end_date, duration_hours, status, progress_status)
    VALUES (t3, 'Python Data Analysis', 'pandas, numpy, and matplotlib',
            'ONLINE', '2026-12-15', '2026-12-19', 15.00, 'PUBLISHED', 'NOT_STARTED')
    RETURNING course_id INTO c7;

    INSERT INTO courses (trainer_id, title, description, training_mode,
                         start_date, end_date, duration_hours, status, progress_status)
    VALUES (t1, 'Git & GitHub Essentials', 'Version control workflows',
            'ONLINE', '2026-12-10', '2026-12-11', 6.00, 'PUBLISHED', 'IN_PROGRESS')
    RETURNING course_id INTO c8;

    INSERT INTO courses (trainer_id, title, description, training_mode,
                         start_date, end_date, duration_hours, status, progress_status)
    VALUES (t4, 'AWS Cloud Practitioner', 'Intro to AWS core services',
            'ONLINE', '2027-01-12', '2027-01-16', 20.00, 'PUBLISHED', 'NOT_STARTED')
    RETURNING course_id INTO c9;

    INSERT INTO courses (trainer_id, title, description, training_mode,
                         start_date, end_date, duration_hours, status, progress_status)
    VALUES (t2, 'TypeScript Deep Dive', 'Advanced TypeScript patterns',
            'ONLINE', '2026-12-22', '2026-12-26', 12.00, 'PUBLISHED', 'NOT_STARTED')
    RETURNING course_id INTO c10;

    -- -------------------------------------------------------------------------
    -- SESSIONS — 4-5 per course, realistic mix of COMPLETED/ONGOING/SCHEDULED
    -- All times in IST (+05:30). Online sessions have NULL venue.
    -- -------------------------------------------------------------------------

    -- C1: Java Basics (OFFLINE - Kolkata) — 5 sessions, course IN_PROGRESS
    INSERT INTO sessions (course_id, trainer_id, title, venue, start_at, end_at, capacity, status)
    VALUES
        (c1, t1, 'Java Basics - Intro & Setup',       'Room 101', '2026-12-07 10:00+05:30', '2026-12-07 13:00+05:30', 30, 'COMPLETED'),
        (c1, t1, 'Java Basics - OOP Fundamentals',    'Room 101', '2026-12-08 10:00+05:30', '2026-12-08 13:00+05:30', 30, 'COMPLETED'),
        (c1, t1, 'Java Basics - Collections',         'Room 101', '2026-12-09 10:00+05:30', '2026-12-09 13:00+05:30', 30, 'ONGOING'),
        (c1, t1, 'Java Basics - Exception Handling',  'Room 101', '2026-12-10 10:00+05:30', '2026-12-10 13:00+05:30', 30, 'SCHEDULED'),
        (c1, t1, 'Java Basics - Final Project',       'Room 101', '2026-12-11 10:00+05:30', '2026-12-11 13:00+05:30', 30, 'SCHEDULED');

    -- C2: Spring Boot Fundamentals (OFFLINE - Mumbai) — 5 sessions, NOT_STARTED
    INSERT INTO sessions (course_id, trainer_id, title, venue, start_at, end_at, capacity, status)
    VALUES
        (c2, t2, 'Spring Boot - Project Setup',       'Lab A', '2026-12-14 09:30+05:30', '2026-12-14 12:30+05:30', 25, 'SCHEDULED'),
        (c2, t2, 'Spring Boot - REST Controllers',    'Lab A', '2026-12-15 09:30+05:30', '2026-12-15 12:30+05:30', 25, 'SCHEDULED'),
        (c2, t2, 'Spring Boot - JPA & Hibernate',     'Lab A', '2026-12-16 09:30+05:30', '2026-12-16 12:30+05:30', 25, 'SCHEDULED'),
        (c2, t2, 'Spring Boot - Security Basics',     'Lab A', '2026-12-17 09:30+05:30', '2026-12-17 12:30+05:30', 25, 'SCHEDULED'),
        (c2, t2, 'Spring Boot - Deployment',          'Lab A', '2026-12-18 09:30+05:30', '2026-12-18 12:30+05:30', 25, 'SCHEDULED');

    -- C3: Database Design (OFFLINE - Delhi) — 4 sessions
    INSERT INTO sessions (course_id, trainer_id, title, venue, start_at, end_at, capacity, status)
    VALUES
        (c3, t3, 'DB Design - ER Modelling',          'Conf Room B', '2026-12-21 10:00+05:30', '2026-12-21 13:00+05:30', 20, 'SCHEDULED'),
        (c3, t3, 'DB Design - Normalisation',         'Conf Room B', '2026-12-22 10:00+05:30', '2026-12-22 13:00+05:30', 20, 'SCHEDULED'),
        (c3, t3, 'DB Design - SQL Queries',           'Conf Room B', '2026-12-23 10:00+05:30', '2026-12-23 13:00+05:30', 20, 'SCHEDULED'),
        (c3, t3, 'DB Design - Indexes & Performance', 'Conf Room B', '2026-12-24 10:00+05:30', '2026-12-24 13:00+05:30', 20, 'SCHEDULED');

    -- C4: Docker & Kubernetes (OFFLINE - Kolkata) — 5 sessions
    INSERT INTO sessions (course_id, trainer_id, title, venue, start_at, end_at, capacity, status)
    VALUES
        (c4, t1, 'Docker - Containers & Images',      'Lab 2', '2027-01-05 10:00+05:30', '2027-01-05 13:00+05:30', 20, 'SCHEDULED'),
        (c4, t1, 'Docker - Compose & Networking',     'Lab 2', '2027-01-06 10:00+05:30', '2027-01-06 13:00+05:30', 20, 'SCHEDULED'),
        (c4, t1, 'Kubernetes - Pods & Services',      'Lab 2', '2027-01-07 10:00+05:30', '2027-01-07 13:00+05:30', 20, 'SCHEDULED'),
        (c4, t1, 'Kubernetes - Deployments',          'Lab 2', '2027-01-08 10:00+05:30', '2027-01-08 13:00+05:30', 20, 'SCHEDULED'),
        (c4, t1, 'K8s - Capstone & Review',           'Lab 2', '2027-01-09 10:00+05:30', '2027-01-09 13:00+05:30', 20, 'SCHEDULED');

    -- C5: Agile & Scrum Workshop (OFFLINE - Mumbai) — 4 sessions
    INSERT INTO sessions (course_id, trainer_id, title, venue, start_at, end_at, capacity, status)
    VALUES
        (c5, t4, 'Agile Principles & Values',         'Hall 3', '2026-12-28 09:00+05:30', '2026-12-28 11:00+05:30', 40, 'SCHEDULED'),
        (c5, t4, 'Scrum Roles & Ceremonies',          'Hall 3', '2026-12-28 12:00+05:30', '2026-12-28 14:00+05:30', 40, 'SCHEDULED'),
        (c5, t4, 'Sprint Planning & Retrospectives',  'Hall 3', '2026-12-29 09:00+05:30', '2026-12-29 11:00+05:30', 40, 'SCHEDULED'),
        (c5, t4, 'Agile Estimation & Velocity',       'Hall 3', '2026-12-29 12:00+05:30', '2026-12-29 14:00+05:30', 40, 'SCHEDULED');

    -- C6: React for Beginners (ONLINE) — 5 sessions, IN_PROGRESS
    INSERT INTO sessions (course_id, trainer_id, title, venue, start_at, end_at, capacity, status)
    VALUES
        (c6, t2, 'React - JSX & Components',         NULL, '2026-12-08 11:00+05:30', '2026-12-08 13:00+05:30', 50, 'COMPLETED'),
        (c6, t2, 'React - Props & State',             NULL, '2026-12-09 11:00+05:30', '2026-12-09 13:00+05:30', 50, 'COMPLETED'),
        (c6, t2, 'React - Hooks Deep Dive',           NULL, '2026-12-10 11:00+05:30', '2026-12-10 13:00+05:30', 50, 'ONGOING'),
        (c6, t2, 'React - Routing & Forms',           NULL, '2026-12-11 11:00+05:30', '2026-12-11 13:00+05:30', 50, 'SCHEDULED'),
        (c6, t2, 'React - API Integration',           NULL, '2026-12-12 11:00+05:30', '2026-12-12 13:00+05:30', 50, 'SCHEDULED');

    -- C7: Python Data Analysis (ONLINE) — 4 sessions
    INSERT INTO sessions (course_id, trainer_id, title, venue, start_at, end_at, capacity, status)
    VALUES
        (c7, t3, 'Python - NumPy Basics',             NULL, '2026-12-15 10:00+05:30', '2026-12-15 12:00+05:30', 60, 'SCHEDULED'),
        (c7, t3, 'Python - pandas DataFrames',        NULL, '2026-12-16 10:00+05:30', '2026-12-16 12:00+05:30', 60, 'SCHEDULED'),
        (c7, t3, 'Python - Data Visualisation',       NULL, '2026-12-17 10:00+05:30', '2026-12-17 12:00+05:30', 60, 'SCHEDULED'),
        (c7, t3, 'Python - Capstone Project',         NULL, '2026-12-19 10:00+05:30', '2026-12-19 12:00+05:30', 60, 'SCHEDULED');

    -- C8: Git & GitHub Essentials (ONLINE) — 4 sessions, IN_PROGRESS
    INSERT INTO sessions (course_id, trainer_id, title, venue, start_at, end_at, capacity, status)
    VALUES
        (c8, t1, 'Git - Basics & Branching',          NULL, '2026-12-10 15:00+05:30', '2026-12-10 17:00+05:30', 50, 'COMPLETED'),
        (c8, t1, 'Git - Merging & Rebasing',          NULL, '2026-12-10 18:00+05:30', '2026-12-10 20:00+05:30', 50, 'ONGOING'),
        (c8, t1, 'GitHub - Pull Requests & Reviews',  NULL, '2026-12-11 15:00+05:30', '2026-12-11 17:00+05:30', 50, 'SCHEDULED'),
        (c8, t1, 'GitHub - Actions & CI/CD',          NULL, '2026-12-11 18:00+05:30', '2026-12-11 20:00+05:30', 50, 'SCHEDULED');

    -- C9: AWS Cloud Practitioner (ONLINE) — 5 sessions
    INSERT INTO sessions (course_id, trainer_id, title, venue, start_at, end_at, capacity, status)
    VALUES
        (c9, t4, 'AWS - Cloud Fundamentals',          NULL, '2027-01-12 10:00+05:30', '2027-01-12 12:00+05:30', 80, 'SCHEDULED'),
        (c9, t4, 'AWS - IAM & Security',              NULL, '2027-01-13 10:00+05:30', '2027-01-13 12:00+05:30', 80, 'SCHEDULED'),
        (c9, t4, 'AWS - EC2 & VPC',                   NULL, '2027-01-14 10:00+05:30', '2027-01-14 12:00+05:30', 80, 'SCHEDULED'),
        (c9, t4, 'AWS - S3 & RDS',                    NULL, '2027-01-15 10:00+05:30', '2027-01-15 12:00+05:30', 80, 'SCHEDULED'),
        (c9, t4, 'AWS - Exam Prep & Review',          NULL, '2027-01-16 10:00+05:30', '2027-01-16 12:00+05:30', 80, 'SCHEDULED');

    -- C10: TypeScript Deep Dive (ONLINE) — 5 sessions
    INSERT INTO sessions (course_id, trainer_id, title, venue, start_at, end_at, capacity, status)
    VALUES
        (c10, t2, 'TypeScript - Types & Interfaces',  NULL, '2026-12-22 11:00+05:30', '2026-12-22 13:00+05:30', 50, 'SCHEDULED'),
        (c10, t2, 'TypeScript - Generics',            NULL, '2026-12-23 11:00+05:30', '2026-12-23 13:00+05:30', 50, 'SCHEDULED'),
        (c10, t2, 'TypeScript - Decorators',          NULL, '2026-12-24 11:00+05:30', '2026-12-24 13:00+05:30', 50, 'SCHEDULED'),
        (c10, t2, 'TypeScript - Advanced Patterns',   NULL, '2026-12-25 11:00+05:30', '2026-12-25 13:00+05:30', 50, 'SCHEDULED'),
        (c10, t2, 'TypeScript - Project Review',      NULL, '2026-12-26 11:00+05:30', '2026-12-26 13:00+05:30', 50, 'SCHEDULED');

END;
$$;
