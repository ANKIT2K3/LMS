DO $$
DECLARE
    trainer_role_id BIGINT := (SELECT role_id FROM roles WHERE role_code = 'TRAINER');
    learner_role_id BIGINT := (SELECT role_id FROM roles WHERE role_code = 'LEARNER');

    -- Locations (all 9 Deloitte India offices)
    kolkata_id    BIGINT;
    mumbai_id     BIGINT;
    delhi_id      BIGINT;
    bengaluru_id  BIGINT;
    hyderabad_id  BIGINT;
    pune_id       BIGINT;
    chennai_id    BIGINT;
    noida_id      BIGINT;
    ahmedabad_id  BIGINT;

    -- Trainers
    t1 BIGINT; t2 BIGINT; t3 BIGINT; t4 BIGINT;

    -- Learners
    l1 BIGINT; l2 BIGINT; l3 BIGINT; l4 BIGINT; l5 BIGINT; l6 BIGINT;

    -- Courses (10 offline, one per location + one extra for Kolkata & Mumbai)
    c1  BIGINT; c2  BIGINT; c3  BIGINT; c4  BIGINT; c5  BIGINT;
    c6  BIGINT; c7  BIGINT; c8  BIGINT; c9  BIGINT; c10 BIGINT;
    c11 BIGINT;

BEGIN

    -- -------------------------------------------------------------------------
    -- LOCATIONS — all 9 Deloitte India offices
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

    INSERT INTO locations (location_name, address, city_name)
    VALUES ('Deloitte Bengaluru', 'Prestige Trade Tower, Level 19, 46 Palace Road', 'BENGALURU')
    RETURNING location_id INTO bengaluru_id;

    INSERT INTO locations (location_name, address, city_name)
    VALUES ('Deloitte Hyderabad', 'Deloitte Centre, Hitech City, Madhapur', 'HYDERABAD')
    RETURNING location_id INTO hyderabad_id;

    INSERT INTO locations (location_name, address, city_name)
    VALUES ('Deloitte Pune', 'ICC Trade Tower, B Wing, Senapati Bapat Road', 'PUNE')
    RETURNING location_id INTO pune_id;

    INSERT INTO locations (location_name, address, city_name)
    VALUES ('Deloitte Chennai', 'ASV Ramana Towers, 52 Venkatnarayana Road, T. Nagar', 'CHENNAI')
    RETURNING location_id INTO chennai_id;

    INSERT INTO locations (location_name, address, city_name)
    VALUES ('Deloitte Noida', 'Plot No. 7-B, Sector 125, Noida', 'NOIDA')
    RETURNING location_id INTO noida_id;

    INSERT INTO locations (location_name, address, city_name)
    VALUES ('Deloitte Ahmedabad', '19 & 20 Liverpool House, Paldi', 'AHMEDABAD')
    RETURNING location_id INTO ahmedabad_id;

    -- -------------------------------------------------------------------------
    -- TRAINERS
    -- -------------------------------------------------------------------------
    INSERT INTO users (role_id, location_id, employee_code, full_name, email)
    VALUES (trainer_role_id, kolkata_id,   'TRN-001', 'Ananya Sen',   'ananya@example.com')
    RETURNING user_id INTO t1;

    INSERT INTO users (role_id, location_id, employee_code, full_name, email)
    VALUES (trainer_role_id, mumbai_id,    'TRN-002', 'Arjun Roy',    'arjun@example.com')
    RETURNING user_id INTO t2;

    INSERT INTO users (role_id, location_id, employee_code, full_name, email)
    VALUES (trainer_role_id, delhi_id,     'TRN-003', 'Priya Sharma', 'priya@example.com')
    RETURNING user_id INTO t3;

    INSERT INTO users (role_id, location_id, employee_code, full_name, email)
    VALUES (trainer_role_id, bengaluru_id, 'TRN-004', 'Karan Mehta',  'karan@example.com')
    RETURNING user_id INTO t4;

    -- -------------------------------------------------------------------------
    -- LEARNERS
    -- -------------------------------------------------------------------------
    INSERT INTO users (role_id, location_id, employee_code, full_name, email)
    VALUES (learner_role_id, kolkata_id,   'EMP-101', 'Rahul Das',    'rahul@example.com')
    RETURNING user_id INTO l1;

    INSERT INTO users (role_id, location_id, employee_code, full_name, email)
    VALUES (learner_role_id, mumbai_id,    'EMP-102', 'Sneha Patil',  'sneha@example.com')
    RETURNING user_id INTO l2;

    INSERT INTO users (role_id, location_id, employee_code, full_name, email)
    VALUES (learner_role_id, delhi_id,     'EMP-103', 'Amit Verma',   'amit@example.com')
    RETURNING user_id INTO l3;

    INSERT INTO users (role_id, location_id, employee_code, full_name, email)
    VALUES (learner_role_id, bengaluru_id, 'EMP-104', 'Pooja Ghosh',  'pooja@example.com')
    RETURNING user_id INTO l4;

    INSERT INTO users (role_id, location_id, employee_code, full_name, email)
    VALUES (learner_role_id, hyderabad_id, 'EMP-105', 'Nikhil Joshi', 'nikhil@example.com')
    RETURNING user_id INTO l5;

    INSERT INTO users (role_id, location_id, employee_code, full_name, email)
    VALUES (learner_role_id, pune_id,      'EMP-106', 'Divya Nair',   'divya@example.com')
    RETURNING user_id INTO l6;

    -- -------------------------------------------------------------------------
    -- COURSES — all OFFLINE, covering all 9 locations
    -- -------------------------------------------------------------------------

    -- C1: Kolkata — Java Basics (IN_PROGRESS: 2 completed, 3 upcoming)
    INSERT INTO courses (trainer_id, location_id, title, description, training_mode,
                         start_date, end_date, duration_hours, status, progress_status)
    VALUES (t1, kolkata_id, 'Java Basics',
            'Core Java for beginners',
            'OFFLINE', '2026-12-05', '2026-12-11', 15.00, 'PUBLISHED', 'IN_PROGRESS')
    RETURNING course_id INTO c1;

    -- C2: Mumbai — Spring Boot Fundamentals (NOT_STARTED)
    INSERT INTO courses (trainer_id, location_id, title, description, training_mode,
                         start_date, end_date, duration_hours, status, progress_status)
    VALUES (t2, mumbai_id, 'Spring Boot Fundamentals',
            'REST APIs with Spring Boot',
            'OFFLINE', '2026-12-14', '2026-12-18', 20.00, 'PUBLISHED', 'NOT_STARTED')
    RETURNING course_id INTO c2;

    -- C3: Delhi — Database Design (NOT_STARTED)
    INSERT INTO courses (trainer_id, location_id, title, description, training_mode,
                         start_date, end_date, duration_hours, status, progress_status)
    VALUES (t3, delhi_id, 'Database Design',
            'Relational DB design and SQL',
            'OFFLINE', '2026-12-21', '2026-12-24', 12.00, 'PUBLISHED', 'NOT_STARTED')
    RETURNING course_id INTO c3;

    -- C4: Bengaluru — Agile & Scrum Workshop (NOT_STARTED)
    INSERT INTO courses (trainer_id, location_id, title, description, training_mode,
                         start_date, end_date, duration_hours, status, progress_status)
    VALUES (t4, bengaluru_id, 'Agile & Scrum Workshop',
            'Scrum ceremonies and practices',
            'OFFLINE', '2026-12-28', '2026-12-30', 8.00, 'PUBLISHED', 'NOT_STARTED')
    RETURNING course_id INTO c4;

    -- C5: Hyderabad — Docker & Kubernetes (NOT_STARTED)
    INSERT INTO courses (trainer_id, location_id, title, description, training_mode,
                         start_date, end_date, duration_hours, status, progress_status)
    VALUES (t1, hyderabad_id, 'Docker & Kubernetes',
            'Container orchestration hands-on',
            'OFFLINE', '2027-01-05', '2027-01-09', 18.00, 'PUBLISHED', 'NOT_STARTED')
    RETURNING course_id INTO c5;

    -- C6: Pune — Python for Data Analysis (NOT_STARTED)
    INSERT INTO courses (trainer_id, location_id, title, description, training_mode,
                         start_date, end_date, duration_hours, status, progress_status)
    VALUES (t3, pune_id, 'Python for Data Analysis',
            'pandas, numpy, and matplotlib',
            'OFFLINE', '2027-01-12', '2027-01-16', 15.00, 'PUBLISHED', 'NOT_STARTED')
    RETURNING course_id INTO c6;

    -- C7: Chennai — React for Beginners (NOT_STARTED)
    INSERT INTO courses (trainer_id, location_id, title, description, training_mode,
                         start_date, end_date, duration_hours, status, progress_status)
    VALUES (t2, chennai_id, 'React for Beginners',
            'Build UIs with React and hooks',
            'OFFLINE', '2027-01-19', '2027-01-23', 10.00, 'PUBLISHED', 'NOT_STARTED')
    RETURNING course_id INTO c7;

    -- C8: Noida — Cybersecurity Fundamentals (NOT_STARTED)
    INSERT INTO courses (trainer_id, location_id, title, description, training_mode,
                         start_date, end_date, duration_hours, status, progress_status)
    VALUES (t3, noida_id, 'Cybersecurity Fundamentals',
            'Threat modelling and secure coding',
            'OFFLINE', '2027-01-26', '2027-01-29', 12.00, 'PUBLISHED', 'NOT_STARTED')
    RETURNING course_id INTO c8;

    -- C9: Ahmedabad — Cloud Architecture on AWS (NOT_STARTED)
    INSERT INTO courses (trainer_id, location_id, title, description, training_mode,
                         start_date, end_date, duration_hours, status, progress_status)
    VALUES (t4, ahmedabad_id, 'Cloud Architecture on AWS',
            'EC2, S3, RDS and core AWS services',
            'OFFLINE', '2027-02-02', '2027-02-06', 20.00, 'PUBLISHED', 'NOT_STARTED')
    RETURNING course_id INTO c9;

    -- C10: Kolkata (2nd) — Design Thinking Workshop (COMPLETED: all sessions done)
    INSERT INTO courses (trainer_id, location_id, title, description, training_mode,
                         start_date, end_date, duration_hours, status, progress_status)
    VALUES (t1, kolkata_id, 'Design Thinking Workshop',
            'Human-centred design and ideation',
            'OFFLINE', '2026-11-24', '2026-11-28', 10.00, 'PUBLISHED', 'COMPLETED')
    RETURNING course_id INTO c10;

    -- C11: Mumbai (2nd) — TypeScript Deep Dive (NOT_STARTED)
    INSERT INTO courses (trainer_id, location_id, title, description, training_mode,
                         start_date, end_date, duration_hours, status, progress_status)
    VALUES (t2, mumbai_id, 'TypeScript Deep Dive',
            'Advanced TypeScript patterns and generics',
            'OFFLINE', '2027-02-09', '2027-02-13', 12.00, 'PUBLISHED', 'NOT_STARTED')
    RETURNING course_id INTO c11;

    -- -------------------------------------------------------------------------
    -- SESSIONS
    -- -------------------------------------------------------------------------

    -- C1: Java Basics — Kolkata, Room 101 (IN_PROGRESS: 2 COMPLETED, 1 ONGOING, 2 SCHEDULED)
    INSERT INTO sessions (course_id, trainer_id, title, venue, start_at, end_at, capacity, status) VALUES
        (c1, t1, 'Java Basics - Intro & Setup',      'Room 101', '2026-12-05 10:00+05:30', '2026-12-05 13:00+05:30', 30, 'COMPLETED'),
        (c1, t1, 'Java Basics - OOP Fundamentals',   'Room 101', '2026-12-07 10:00+05:30', '2026-12-07 13:00+05:30', 30, 'COMPLETED'),
        (c1, t1, 'Java Basics - Collections',        'Room 101', '2026-12-08 10:00+05:30', '2026-12-08 13:00+05:30', 30, 'ONGOING'),
        (c1, t1, 'Java Basics - Exception Handling', 'Room 101', '2026-12-10 10:00+05:30', '2026-12-10 13:00+05:30', 30, 'SCHEDULED'),
        (c1, t1, 'Java Basics - Final Project',      'Room 101', '2026-12-11 10:00+05:30', '2026-12-11 13:00+05:30', 30, 'SCHEDULED');

    -- C2: Spring Boot Fundamentals — Mumbai, Lab A
    INSERT INTO sessions (course_id, trainer_id, title, venue, start_at, end_at, capacity, status) VALUES
        (c2, t2, 'Spring Boot - Project Setup',    'Lab A', '2026-12-14 09:30+05:30', '2026-12-14 12:30+05:30', 25, 'SCHEDULED'),
        (c2, t2, 'Spring Boot - REST Controllers', 'Lab A', '2026-12-15 09:30+05:30', '2026-12-15 12:30+05:30', 25, 'SCHEDULED'),
        (c2, t2, 'Spring Boot - JPA & Hibernate',  'Lab A', '2026-12-16 09:30+05:30', '2026-12-16 12:30+05:30', 25, 'SCHEDULED'),
        (c2, t2, 'Spring Boot - Security Basics',  'Lab A', '2026-12-17 09:30+05:30', '2026-12-17 12:30+05:30', 25, 'SCHEDULED'),
        (c2, t2, 'Spring Boot - Deployment',       'Lab A', '2026-12-18 09:30+05:30', '2026-12-18 12:30+05:30', 25, 'SCHEDULED');

    -- C3: Database Design — Delhi, Conf Room B
    INSERT INTO sessions (course_id, trainer_id, title, venue, start_at, end_at, capacity, status) VALUES
        (c3, t3, 'DB Design - ER Modelling',          'Conf Room B', '2026-12-21 10:00+05:30', '2026-12-21 13:00+05:30', 20, 'SCHEDULED'),
        (c3, t3, 'DB Design - Normalisation',         'Conf Room B', '2026-12-22 10:00+05:30', '2026-12-22 13:00+05:30', 20, 'SCHEDULED'),
        (c3, t3, 'DB Design - SQL Queries',           'Conf Room B', '2026-12-23 10:00+05:30', '2026-12-23 13:00+05:30', 20, 'SCHEDULED'),
        (c3, t3, 'DB Design - Indexes & Performance', 'Conf Room B', '2026-12-24 10:00+05:30', '2026-12-24 13:00+05:30', 20, 'SCHEDULED');

    -- C4: Agile & Scrum — Bengaluru, Hall 3
    INSERT INTO sessions (course_id, trainer_id, title, venue, start_at, end_at, capacity, status) VALUES
        (c4, t4, 'Agile Principles & Values',        'Hall 3', '2026-12-28 09:00+05:30', '2026-12-28 11:00+05:30', 40, 'SCHEDULED'),
        (c4, t4, 'Scrum Roles & Ceremonies',         'Hall 3', '2026-12-28 12:00+05:30', '2026-12-28 14:00+05:30', 40, 'SCHEDULED'),
        (c4, t4, 'Sprint Planning & Retrospectives', 'Hall 3', '2026-12-29 09:00+05:30', '2026-12-29 11:00+05:30', 40, 'SCHEDULED'),
        (c4, t4, 'Agile Estimation & Velocity',      'Hall 3', '2026-12-29 12:00+05:30', '2026-12-29 14:00+05:30', 40, 'SCHEDULED');

    -- C5: Docker & Kubernetes — Hyderabad, Lab 2
    INSERT INTO sessions (course_id, trainer_id, title, venue, start_at, end_at, capacity, status) VALUES
        (c5, t1, 'Docker - Containers & Images',  'Lab 2', '2027-01-05 10:00+05:30', '2027-01-05 13:00+05:30', 20, 'SCHEDULED'),
        (c5, t1, 'Docker - Compose & Networking', 'Lab 2', '2027-01-06 10:00+05:30', '2027-01-06 13:00+05:30', 20, 'SCHEDULED'),
        (c5, t1, 'Kubernetes - Pods & Services',  'Lab 2', '2027-01-07 10:00+05:30', '2027-01-07 13:00+05:30', 20, 'SCHEDULED'),
        (c5, t1, 'Kubernetes - Deployments',      'Lab 2', '2027-01-08 10:00+05:30', '2027-01-08 13:00+05:30', 20, 'SCHEDULED'),
        (c5, t1, 'K8s - Capstone & Review',       'Lab 2', '2027-01-09 10:00+05:30', '2027-01-09 13:00+05:30', 20, 'SCHEDULED');

    -- C6: Python for Data Analysis — Pune, Training Room C
    INSERT INTO sessions (course_id, trainer_id, title, venue, start_at, end_at, capacity, status) VALUES
        (c6, t3, 'Python - NumPy Basics',        'Training Room C', '2027-01-12 10:00+05:30', '2027-01-12 12:00+05:30', 30, 'SCHEDULED'),
        (c6, t3, 'Python - pandas DataFrames',   'Training Room C', '2027-01-13 10:00+05:30', '2027-01-13 12:00+05:30', 30, 'SCHEDULED'),
        (c6, t3, 'Python - Data Visualisation',  'Training Room C', '2027-01-14 10:00+05:30', '2027-01-14 12:00+05:30', 30, 'SCHEDULED'),
        (c6, t3, 'Python - Capstone Project',    'Training Room C', '2027-01-16 10:00+05:30', '2027-01-16 12:00+05:30', 30, 'SCHEDULED');

    -- C7: React for Beginners — Chennai, Lab B
    INSERT INTO sessions (course_id, trainer_id, title, venue, start_at, end_at, capacity, status) VALUES
        (c7, t2, 'React - JSX & Components',  'Lab B', '2027-01-19 11:00+05:30', '2027-01-19 13:00+05:30', 25, 'SCHEDULED'),
        (c7, t2, 'React - Props & State',      'Lab B', '2027-01-20 11:00+05:30', '2027-01-20 13:00+05:30', 25, 'SCHEDULED'),
        (c7, t2, 'React - Hooks Deep Dive',    'Lab B', '2027-01-21 11:00+05:30', '2027-01-21 13:00+05:30', 25, 'SCHEDULED'),
        (c7, t2, 'React - Routing & Forms',    'Lab B', '2027-01-22 11:00+05:30', '2027-01-22 13:00+05:30', 25, 'SCHEDULED'),
        (c7, t2, 'React - API Integration',    'Lab B', '2027-01-23 11:00+05:30', '2027-01-23 13:00+05:30', 25, 'SCHEDULED');

    -- C8: Cybersecurity Fundamentals — Noida, Seminar Hall
    INSERT INTO sessions (course_id, trainer_id, title, venue, start_at, end_at, capacity, status) VALUES
        (c8, t3, 'Cybersecurity - Threat Landscape',  'Seminar Hall', '2027-01-26 10:00+05:30', '2027-01-26 13:00+05:30', 35, 'SCHEDULED'),
        (c8, t3, 'Cybersecurity - Secure Coding',     'Seminar Hall', '2027-01-27 10:00+05:30', '2027-01-27 13:00+05:30', 35, 'SCHEDULED'),
        (c8, t3, 'Cybersecurity - Network Security',  'Seminar Hall', '2027-01-28 10:00+05:30', '2027-01-28 13:00+05:30', 35, 'SCHEDULED'),
        (c8, t3, 'Cybersecurity - Incident Response', 'Seminar Hall', '2027-01-29 10:00+05:30', '2027-01-29 13:00+05:30', 35, 'SCHEDULED');

    -- C9: Cloud Architecture on AWS — Ahmedabad, Training Centre
    INSERT INTO sessions (course_id, trainer_id, title, venue, start_at, end_at, capacity, status) VALUES
        (c9, t4, 'AWS - Cloud Fundamentals', 'Training Centre', '2027-02-02 10:00+05:30', '2027-02-02 12:30+05:30', 30, 'SCHEDULED'),
        (c9, t4, 'AWS - IAM & Security',     'Training Centre', '2027-02-03 10:00+05:30', '2027-02-03 12:30+05:30', 30, 'SCHEDULED'),
        (c9, t4, 'AWS - EC2 & VPC',          'Training Centre', '2027-02-04 10:00+05:30', '2027-02-04 12:30+05:30', 30, 'SCHEDULED'),
        (c9, t4, 'AWS - S3 & RDS',           'Training Centre', '2027-02-05 10:00+05:30', '2027-02-05 12:30+05:30', 30, 'SCHEDULED'),
        (c9, t4, 'AWS - Exam Prep & Review', 'Training Centre', '2027-02-06 10:00+05:30', '2027-02-06 12:30+05:30', 30, 'SCHEDULED');

    -- C10: Design Thinking Workshop — Kolkata, Room A1 (COMPLETED: all sessions done)
    INSERT INTO sessions (course_id, trainer_id, title, venue, start_at, end_at, capacity, status) VALUES
        (c10, t1, 'Design Thinking - Empathise',    'Room A1', '2026-11-24 10:00+05:30', '2026-11-24 13:00+05:30', 25, 'COMPLETED'),
        (c10, t1, 'Design Thinking - Define',       'Room A1', '2026-11-25 10:00+05:30', '2026-11-25 13:00+05:30', 25, 'COMPLETED'),
        (c10, t1, 'Design Thinking - Ideate',       'Room A1', '2026-11-26 10:00+05:30', '2026-11-26 13:00+05:30', 25, 'COMPLETED'),
        (c10, t1, 'Design Thinking - Prototype',    'Room A1', '2026-11-27 10:00+05:30', '2026-11-27 13:00+05:30', 25, 'COMPLETED'),
        (c10, t1, 'Design Thinking - Test & Iterate','Room A1', '2026-11-28 10:00+05:30', '2026-11-28 13:00+05:30', 25, 'COMPLETED');

    -- C11: TypeScript Deep Dive — Mumbai, Lab B
    INSERT INTO sessions (course_id, trainer_id, title, venue, start_at, end_at, capacity, status) VALUES
        (c11, t2, 'TypeScript - Types & Interfaces', 'Lab B', '2027-02-09 11:00+05:30', '2027-02-09 13:00+05:30', 25, 'SCHEDULED'),
        (c11, t2, 'TypeScript - Generics',           'Lab B', '2027-02-10 11:00+05:30', '2027-02-10 13:00+05:30', 25, 'SCHEDULED'),
        (c11, t2, 'TypeScript - Decorators',         'Lab B', '2027-02-11 11:00+05:30', '2027-02-11 13:00+05:30', 25, 'SCHEDULED'),
        (c11, t2, 'TypeScript - Advanced Patterns',  'Lab B', '2027-02-12 11:00+05:30', '2027-02-12 13:00+05:30', 25, 'SCHEDULED'),
        (c11, t2, 'TypeScript - Project Review',     'Lab B', '2027-02-13 11:00+05:30', '2027-02-13 13:00+05:30', 25, 'SCHEDULED');

    -- -------------------------------------------------------------------------
    -- ENROLLMENTS — seed realistic enrollment data for testing
    -- Rahul (l1): enrolled in Java Basics (c1) and Design Thinking (c10)
    -- Sneha (l2): enrolled in Spring Boot (c2) and Agile (c4)
    -- Amit  (l3): enrolled in Database Design (c3)
    -- Pooja (l4): enrolled in Agile (c4) and Docker (c5)
    -- -------------------------------------------------------------------------
    INSERT INTO enrollments (learner_id, course_id) VALUES
        (l1, c1),   -- Rahul → Java Basics        (IN_PROGRESS  — has upcoming + completed sessions)
        (l1, c10),  -- Rahul → Design Thinking    (COMPLETED    — all sessions done)
        (l2, c2),   -- Sneha → Spring Boot        (NOT_STARTED  — all sessions upcoming)
        (l2, c4),   -- Sneha → Agile & Scrum      (NOT_STARTED)
        (l3, c3),   -- Amit  → Database Design    (NOT_STARTED)
        (l4, c4),   -- Pooja → Agile & Scrum      (NOT_STARTED)
        (l4, c5);   -- Pooja → Docker & K8s       (NOT_STARTED)

END;
$$;
