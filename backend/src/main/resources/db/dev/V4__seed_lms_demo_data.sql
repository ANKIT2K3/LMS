DO $$
DECLARE
    trainer_role_id BIGINT := (SELECT role_id FROM roles WHERE role_code = 'TRAINER');
    learner_role_id BIGINT := (SELECT role_id FROM roles WHERE role_code = 'LEARNER');

    -- ── Locations (all 9 Deloitte India offices) ──────────────────────────────
    kolkata_id    BIGINT;
    mumbai_id     BIGINT;
    delhi_id      BIGINT;
    bengaluru_id  BIGINT;
    hyderabad_id  BIGINT;
    pune_id       BIGINT;
    chennai_id    BIGINT;
    noida_id      BIGINT;
    ahmedabad_id  BIGINT;

    -- ── Trainers ──────────────────────────────────────────────────────────────
    t1 BIGINT; t2 BIGINT; t3 BIGINT; t4 BIGINT;

    -- ── Learners ──────────────────────────────────────────────────────────────
    l1 BIGINT; l2 BIGINT; l3 BIGINT; l4 BIGINT; l5 BIGINT; l6 BIGINT;

    -- ── Cohorts (courses) ─────────────────────────────────────────────────────
    -- Cohort = named program grouping multiple sessions
    coh1 BIGINT;   -- Java Basics              (Kolkata,    IN_PROGRESS)
    coh2 BIGINT;   -- Spring Boot Fundamentals  (Mumbai,     NOT_STARTED)
    coh3 BIGINT;   -- Database Design           (Delhi,      NOT_STARTED)
    coh4 BIGINT;   -- Agile & Scrum Workshop    (Bengaluru,  NOT_STARTED)
    coh5 BIGINT;   -- Docker & Kubernetes       (Hyderabad,  NOT_STARTED)
    coh6 BIGINT;   -- Design Thinking Workshop  (Kolkata,    COMPLETED)

    -- ── Sessions ──────────────────────────────────────────────────────────────
    -- Cohort sessions (linked to a cohort)
    s1  BIGINT; s2  BIGINT; s3  BIGINT; s4  BIGINT; s5  BIGINT;  -- coh1
    s6  BIGINT; s7  BIGINT; s8  BIGINT; s9  BIGINT; s10 BIGINT;  -- coh2
    s11 BIGINT; s12 BIGINT; s13 BIGINT; s14 BIGINT;               -- coh3
    s15 BIGINT; s16 BIGINT; s17 BIGINT; s18 BIGINT;               -- coh4
    s19 BIGINT; s20 BIGINT; s21 BIGINT; s22 BIGINT; s23 BIGINT;  -- coh5
    s24 BIGINT; s25 BIGINT; s26 BIGINT; s27 BIGINT; s28 BIGINT;  -- coh6 (all COMPLETED)

    -- ── Events (standalone sessions — not linked to any cohort) ──────────────
    si1 BIGINT;   -- Python for Data Analysis   — Pune        (OFFLINE)
    si2 BIGINT;   -- React Hooks Workshop        — Chennai     (OFFLINE)
    si3 BIGINT;   -- Cybersecurity Essentials    — Noida       (OFFLINE)
    si4 BIGINT;   -- AWS Cloud Overview          — Ahmedabad   (OFFLINE)
    si5 BIGINT;   -- TypeScript Generics         — Mumbai      (OFFLINE)
    si6 BIGINT;   -- GraphQL Fundamentals        — ONLINE
    si7 BIGINT;   -- Microservices with Spring   — ONLINE

BEGIN

    -- =========================================================================
    -- LOCATIONS
    -- =========================================================================
    INSERT INTO locations (location_name, address, city_name)
    VALUES ('Deloitte Kolkata', 'Bengal Intelligent Park, Block EP & GP, Sector V, Salt Lake', 'KOLKATA')
    RETURNING location_id INTO kolkata_id;

    INSERT INTO locations (location_name, address, city_name)
    VALUES ('Deloitte Mumbai', 'Indiabulls Finance Centre, Tower 3, Senapati Bapat Marg, Elphinstone Road', 'MUMBAI')
    RETURNING location_id INTO mumbai_id;

    INSERT INTO locations (location_name, address, city_name)
    VALUES ('Deloitte Delhi', 'One India Bulls Centre, Tower 1, 841 Senapati Bapat Marg', 'DELHI')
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

    -- =========================================================================
    -- TRAINERS
    -- =========================================================================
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

    -- =========================================================================
    -- LEARNERS
    -- =========================================================================
    INSERT INTO users (role_id, location_id, employee_code, full_name, email)
    VALUES (learner_role_id, kolkata_id,   'EMP-101', 'Sohel Datta',    'sohel@example.com')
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

    -- =========================================================================
    -- COHORTS (courses table — acts as a named program container)
    -- Cohort-level fields: title, description, trainer, location, dates, duration
    -- progress_status reflects overall cohort completion
    -- =========================================================================
    INSERT INTO courses (trainer_id, location_id, title, description, training_mode,
                         start_date, end_date, duration_hours, status, progress_status)
    VALUES (t1, kolkata_id, 'Java Basics', 'Core Java for beginners — OOP, collections, exceptions',
            'OFFLINE', '2026-12-05', '2026-12-11', 15.00, 'PUBLISHED', 'IN_PROGRESS')
    RETURNING course_id INTO coh1;

    INSERT INTO courses (trainer_id, location_id, title, description, training_mode,
                         start_date, end_date, duration_hours, status, progress_status)
    VALUES (t2, mumbai_id, 'Spring Boot Fundamentals', 'REST APIs, JPA, Security with Spring Boot',
            'OFFLINE', '2026-12-14', '2026-12-18', 20.00, 'PUBLISHED', 'NOT_STARTED')
    RETURNING course_id INTO coh2;

    INSERT INTO courses (trainer_id, location_id, title, description, training_mode,
                         start_date, end_date, duration_hours, status, progress_status)
    VALUES (t3, delhi_id, 'Database Design', 'Relational DB design, normalisation and SQL',
            'OFFLINE', '2026-12-21', '2026-12-24', 12.00, 'PUBLISHED', 'NOT_STARTED')
    RETURNING course_id INTO coh3;

    INSERT INTO courses (trainer_id, location_id, title, description, training_mode,
                         start_date, end_date, duration_hours, status, progress_status)
    VALUES (t4, bengaluru_id, 'Agile & Scrum Workshop', 'Scrum ceremonies, sprint planning and retrospectives',
            'OFFLINE', '2026-12-28', '2026-12-30', 8.00, 'PUBLISHED', 'NOT_STARTED')
    RETURNING course_id INTO coh4;

    INSERT INTO courses (trainer_id, location_id, title, description, training_mode,
                         start_date, end_date, duration_hours, status, progress_status)
    VALUES (t1, hyderabad_id, 'Docker & Kubernetes', 'Container orchestration hands-on',
            'OFFLINE', '2027-01-05', '2027-01-09', 18.00, 'PUBLISHED', 'NOT_STARTED')
    RETURNING course_id INTO coh5;

    INSERT INTO courses (trainer_id, location_id, title, description, training_mode,
                         start_date, end_date, duration_hours, status, progress_status)
    VALUES (t1, kolkata_id, 'Design Thinking Workshop', 'Human-centred design and ideation — fully completed cohort',
            'OFFLINE', '2026-11-24', '2026-11-28', 10.00, 'PUBLISHED', 'COMPLETED')
    RETURNING course_id INTO coh6;

    -- =========================================================================
    -- COHORT SESSIONS — linked to a cohort (course_id set)
    -- Each session also carries its own training_mode / location / description
    -- =========================================================================

    -- ── coh1: Java Basics — Kolkata, Room 101 (IN_PROGRESS: 2 COMPLETED, 1 ONGOING, 2 SCHEDULED)
    INSERT INTO sessions (course_id, trainer_id, title, description, training_mode, location_id, venue,
                          start_at, end_at, capacity, duration_hours, progress_status, status)
    VALUES (coh1, t1, 'Java Basics - Intro & Setup',
            'JDK setup, first Java program, data types and control flow',
            'OFFLINE', kolkata_id, 'Room 101',
            '2026-12-05 10:00+05:30', '2026-12-05 13:00+05:30', 30, 3.00, 'COMPLETED', 'COMPLETED')
    RETURNING session_id INTO s1;

    INSERT INTO sessions (course_id, trainer_id, title, description, training_mode, location_id, venue,
                          start_at, end_at, capacity, duration_hours, progress_status, status)
    VALUES (coh1, t1, 'Java Basics - OOP Fundamentals',
            'Classes, objects, inheritance, polymorphism and encapsulation',
            'OFFLINE', kolkata_id, 'Room 101',
            '2026-12-07 10:00+05:30', '2026-12-07 13:00+05:30', 30, 3.00, 'COMPLETED', 'COMPLETED')
    RETURNING session_id INTO s2;

    INSERT INTO sessions (course_id, trainer_id, title, description, training_mode, location_id, venue,
                          start_at, end_at, capacity, duration_hours, progress_status, status)
    VALUES (coh1, t1, 'Java Basics - Collections',
            'List, Set, Map and iterators in Java',
            'OFFLINE', kolkata_id, 'Room 101',
            '2026-12-08 10:00+05:30', '2026-12-08 13:00+05:30', 30, 3.00, 'IN_PROGRESS', 'ONGOING')
    RETURNING session_id INTO s3;

    INSERT INTO sessions (course_id, trainer_id, title, description, training_mode, location_id, venue,
                          start_at, end_at, capacity, duration_hours, progress_status, status)
    VALUES (coh1, t1, 'Java Basics - Exception Handling',
            'Checked vs unchecked exceptions, try-catch-finally, custom exceptions',
            'OFFLINE', kolkata_id, 'Room 101',
            '2026-12-10 10:00+05:30', '2026-12-10 13:00+05:30', 30, 3.00, 'NOT_STARTED', 'SCHEDULED')
    RETURNING session_id INTO s4;

    INSERT INTO sessions (course_id, trainer_id, title, description, training_mode, location_id, venue,
                          start_at, end_at, capacity, duration_hours, progress_status, status)
    VALUES (coh1, t1, 'Java Basics - Final Project',
            'Mini project: build a console-based inventory system',
            'OFFLINE', kolkata_id, 'Room 101',
            '2026-12-11 10:00+05:30', '2026-12-11 13:00+05:30', 30, 3.00, 'NOT_STARTED', 'SCHEDULED')
    RETURNING session_id INTO s5;

    -- ── coh2: Spring Boot Fundamentals — Mumbai, Lab A
    INSERT INTO sessions (course_id, trainer_id, title, description, training_mode, location_id, venue,
                          start_at, end_at, capacity, duration_hours, progress_status, status)
    VALUES (coh2, t2, 'Spring Boot - Project Setup',
            'Spring Initializr, project structure and first REST endpoint',
            'OFFLINE', mumbai_id, 'Lab A',
            '2026-12-14 09:30+05:30', '2026-12-14 12:30+05:30', 25, 3.00, 'NOT_STARTED', 'SCHEDULED')
    RETURNING session_id INTO s6;

    INSERT INTO sessions (course_id, trainer_id, title, description, training_mode, location_id, venue,
                          start_at, end_at, capacity, duration_hours, progress_status, status)
    VALUES (coh2, t2, 'Spring Boot - REST Controllers',
            'Request mappings, path variables, request body and response entities',
            'OFFLINE', mumbai_id, 'Lab A',
            '2026-12-15 09:30+05:30', '2026-12-15 12:30+05:30', 25, 4.00, 'NOT_STARTED', 'SCHEDULED')
    RETURNING session_id INTO s7;

    INSERT INTO sessions (course_id, trainer_id, title, description, training_mode, location_id, venue,
                          start_at, end_at, capacity, duration_hours, progress_status, status)
    VALUES (coh2, t2, 'Spring Boot - JPA & Hibernate',
            'Entity mappings, repositories and JPQL queries',
            'OFFLINE', mumbai_id, 'Lab A',
            '2026-12-16 09:30+05:30', '2026-12-16 12:30+05:30', 25, 4.00, 'NOT_STARTED', 'SCHEDULED')
    RETURNING session_id INTO s8;

    INSERT INTO sessions (course_id, trainer_id, title, description, training_mode, location_id, venue,
                          start_at, end_at, capacity, duration_hours, progress_status, status)
    VALUES (coh2, t2, 'Spring Boot - Security Basics',
            'HTTP Basic auth, Spring Security filter chain, roles',
            'OFFLINE', mumbai_id, 'Lab A',
            '2026-12-17 09:30+05:30', '2026-12-17 12:30+05:30', 25, 4.00, 'NOT_STARTED', 'SCHEDULED')
    RETURNING session_id INTO s9;

    INSERT INTO sessions (course_id, trainer_id, title, description, training_mode, location_id, venue,
                          start_at, end_at, capacity, duration_hours, progress_status, status)
    VALUES (coh2, t2, 'Spring Boot - Deployment',
            'Packaging as JAR, Docker containerisation and deployment',
            'OFFLINE', mumbai_id, 'Lab A',
            '2026-12-18 09:30+05:30', '2026-12-18 12:30+05:30', 25, 5.00, 'NOT_STARTED', 'SCHEDULED')
    RETURNING session_id INTO s10;

    -- ── coh3: Database Design — Delhi, Conf Room B
    INSERT INTO sessions (course_id, trainer_id, title, description, training_mode, location_id, venue,
                          start_at, end_at, capacity, duration_hours, progress_status, status)
    VALUES (coh3, t3, 'DB Design - ER Modelling',
            'Entity-relationship diagrams, cardinality and participation',
            'OFFLINE', delhi_id, 'Conf Room B',
            '2026-12-21 10:00+05:30', '2026-12-21 13:00+05:30', 20, 3.00, 'NOT_STARTED', 'SCHEDULED')
    RETURNING session_id INTO s11;

    INSERT INTO sessions (course_id, trainer_id, title, description, training_mode, location_id, venue,
                          start_at, end_at, capacity, duration_hours, progress_status, status)
    VALUES (coh3, t3, 'DB Design - Normalisation',
            '1NF, 2NF, 3NF and BCNF with practical examples',
            'OFFLINE', delhi_id, 'Conf Room B',
            '2026-12-22 10:00+05:30', '2026-12-22 13:00+05:30', 20, 3.00, 'NOT_STARTED', 'SCHEDULED')
    RETURNING session_id INTO s12;

    INSERT INTO sessions (course_id, trainer_id, title, description, training_mode, location_id, venue,
                          start_at, end_at, capacity, duration_hours, progress_status, status)
    VALUES (coh3, t3, 'DB Design - SQL Queries',
            'SELECT, JOINs, subqueries, window functions and CTEs',
            'OFFLINE', delhi_id, 'Conf Room B',
            '2026-12-23 10:00+05:30', '2026-12-23 13:00+05:30', 20, 3.00, 'NOT_STARTED', 'SCHEDULED')
    RETURNING session_id INTO s13;

    INSERT INTO sessions (course_id, trainer_id, title, description, training_mode, location_id, venue,
                          start_at, end_at, capacity, duration_hours, progress_status, status)
    VALUES (coh3, t3, 'DB Design - Indexes & Performance',
            'Index types, EXPLAIN plans and query optimisation',
            'OFFLINE', delhi_id, 'Conf Room B',
            '2026-12-24 10:00+05:30', '2026-12-24 13:00+05:30', 20, 3.00, 'NOT_STARTED', 'SCHEDULED')
    RETURNING session_id INTO s14;

    -- ── coh4: Agile & Scrum — Bengaluru, Hall 3
    INSERT INTO sessions (course_id, trainer_id, title, description, training_mode, location_id, venue,
                          start_at, end_at, capacity, duration_hours, progress_status, status)
    VALUES (coh4, t4, 'Agile Principles & Values',
            'Agile manifesto, 12 principles and common misconceptions',
            'OFFLINE', bengaluru_id, 'Hall 3',
            '2026-12-28 09:00+05:30', '2026-12-28 11:00+05:30', 40, 2.00, 'NOT_STARTED', 'SCHEDULED')
    RETURNING session_id INTO s15;

    INSERT INTO sessions (course_id, trainer_id, title, description, training_mode, location_id, venue,
                          start_at, end_at, capacity, duration_hours, progress_status, status)
    VALUES (coh4, t4, 'Scrum Roles & Ceremonies',
            'Product Owner, Scrum Master, Dev Team, Sprint events',
            'OFFLINE', bengaluru_id, 'Hall 3',
            '2026-12-28 12:00+05:30', '2026-12-28 14:00+05:30', 40, 2.00, 'NOT_STARTED', 'SCHEDULED')
    RETURNING session_id INTO s16;

    INSERT INTO sessions (course_id, trainer_id, title, description, training_mode, location_id, venue,
                          start_at, end_at, capacity, duration_hours, progress_status, status)
    VALUES (coh4, t4, 'Sprint Planning & Retrospectives',
            'Backlog refinement, sprint goal setting and retro formats',
            'OFFLINE', bengaluru_id, 'Hall 3',
            '2026-12-29 09:00+05:30', '2026-12-29 11:00+05:30', 40, 2.00, 'NOT_STARTED', 'SCHEDULED')
    RETURNING session_id INTO s17;

    INSERT INTO sessions (course_id, trainer_id, title, description, training_mode, location_id, venue,
                          start_at, end_at, capacity, duration_hours, progress_status, status)
    VALUES (coh4, t4, 'Agile Estimation & Velocity',
            'Story points, planning poker, velocity charts and release planning',
            'OFFLINE', bengaluru_id, 'Hall 3',
            '2026-12-29 12:00+05:30', '2026-12-29 14:00+05:30', 40, 2.00, 'NOT_STARTED', 'SCHEDULED')
    RETURNING session_id INTO s18;

    -- ── coh5: Docker & Kubernetes — Hyderabad, Lab 2
    INSERT INTO sessions (course_id, trainer_id, title, description, training_mode, location_id, venue,
                          start_at, end_at, capacity, duration_hours, progress_status, status)
    VALUES (coh5, t1, 'Docker - Containers & Images',
            'What containers are, Dockerfile syntax and image layering',
            'OFFLINE', hyderabad_id, 'Lab 2',
            '2027-01-05 10:00+05:30', '2027-01-05 13:00+05:30', 20, 3.00, 'NOT_STARTED', 'SCHEDULED')
    RETURNING session_id INTO s19;

    INSERT INTO sessions (course_id, trainer_id, title, description, training_mode, location_id, venue,
                          start_at, end_at, capacity, duration_hours, progress_status, status)
    VALUES (coh5, t1, 'Docker - Compose & Networking',
            'Multi-container apps with Docker Compose, volumes and networks',
            'OFFLINE', hyderabad_id, 'Lab 2',
            '2027-01-06 10:00+05:30', '2027-01-06 13:00+05:30', 20, 3.00, 'NOT_STARTED', 'SCHEDULED')
    RETURNING session_id INTO s20;

    INSERT INTO sessions (course_id, trainer_id, title, description, training_mode, location_id, venue,
                          start_at, end_at, capacity, duration_hours, progress_status, status)
    VALUES (coh5, t1, 'Kubernetes - Pods & Services',
            'kubectl basics, pod lifecycle, services and labels',
            'OFFLINE', hyderabad_id, 'Lab 2',
            '2027-01-07 10:00+05:30', '2027-01-07 13:00+05:30', 20, 4.00, 'NOT_STARTED', 'SCHEDULED')
    RETURNING session_id INTO s21;

    INSERT INTO sessions (course_id, trainer_id, title, description, training_mode, location_id, venue,
                          start_at, end_at, capacity, duration_hours, progress_status, status)
    VALUES (coh5, t1, 'Kubernetes - Deployments & Scaling',
            'Deployments, ReplicaSets, HPA and rolling updates',
            'OFFLINE', hyderabad_id, 'Lab 2',
            '2027-01-08 10:00+05:30', '2027-01-08 13:00+05:30', 20, 4.00, 'NOT_STARTED', 'SCHEDULED')
    RETURNING session_id INTO s22;

    INSERT INTO sessions (course_id, trainer_id, title, description, training_mode, location_id, venue,
                          start_at, end_at, capacity, duration_hours, progress_status, status)
    VALUES (coh5, t1, 'K8s - Capstone & Review',
            'Deploy a full-stack app on a local K8s cluster, QA and review',
            'OFFLINE', hyderabad_id, 'Lab 2',
            '2027-01-09 10:00+05:30', '2027-01-09 13:00+05:30', 20, 4.00, 'NOT_STARTED', 'SCHEDULED')
    RETURNING session_id INTO s23;

    -- ── coh6: Design Thinking — Kolkata, Room A1 (all COMPLETED)
    INSERT INTO sessions (course_id, trainer_id, title, description, training_mode, location_id, venue,
                          start_at, end_at, capacity, duration_hours, progress_status, status)
    VALUES (coh6, t1, 'Design Thinking - Empathise',
            'User research, empathy maps and personas',
            'OFFLINE', kolkata_id, 'Room A1',
            '2026-11-24 10:00+05:30', '2026-11-24 13:00+05:30', 25, 2.00, 'COMPLETED', 'COMPLETED')
    RETURNING session_id INTO s24;

    INSERT INTO sessions (course_id, trainer_id, title, description, training_mode, location_id, venue,
                          start_at, end_at, capacity, duration_hours, progress_status, status)
    VALUES (coh6, t1, 'Design Thinking - Define',
            'Problem framing, HMW statements and POV',
            'OFFLINE', kolkata_id, 'Room A1',
            '2026-11-25 10:00+05:30', '2026-11-25 13:00+05:30', 25, 2.00, 'COMPLETED', 'COMPLETED')
    RETURNING session_id INTO s25;

    INSERT INTO sessions (course_id, trainer_id, title, description, training_mode, location_id, venue,
                          start_at, end_at, capacity, duration_hours, progress_status, status)
    VALUES (coh6, t1, 'Design Thinking - Ideate',
            'Brainstorming, SCAMPER and idea prioritisation',
            'OFFLINE', kolkata_id, 'Room A1',
            '2026-11-26 10:00+05:30', '2026-11-26 13:00+05:30', 25, 2.00, 'COMPLETED', 'COMPLETED')
    RETURNING session_id INTO s26;

    INSERT INTO sessions (course_id, trainer_id, title, description, training_mode, location_id, venue,
                          start_at, end_at, capacity, duration_hours, progress_status, status)
    VALUES (coh6, t1, 'Design Thinking - Prototype',
            'Low and high fidelity prototypes, wireframing tools',
            'OFFLINE', kolkata_id, 'Room A1',
            '2026-11-27 10:00+05:30', '2026-11-27 13:00+05:30', 25, 2.00, 'COMPLETED', 'COMPLETED')
    RETURNING session_id INTO s27;

    INSERT INTO sessions (course_id, trainer_id, title, description, training_mode, location_id, venue,
                          start_at, end_at, capacity, duration_hours, progress_status, status)
    VALUES (coh6, t1, 'Design Thinking - Test & Iterate',
            'Usability testing, feedback loops and iteration',
            'OFFLINE', kolkata_id, 'Room A1',
            '2026-11-28 10:00+05:30', '2026-11-28 13:00+05:30', 25, 2.00, 'COMPLETED', 'COMPLETED')
    RETURNING session_id INTO s28;

    -- =========================================================================
    -- EVENTS (standalone sessions — no cohort, course_id = NULL)
    -- Each event is an independent session learners can enroll in directly.
    -- =========================================================================
    INSERT INTO sessions (course_id, trainer_id, title, description, training_mode, location_id, venue,
                          start_at, end_at, capacity, duration_hours, progress_status, status)
    VALUES (NULL, t3, 'Python for Data Analysis',
            'pandas, numpy and matplotlib — one-day hands-on workshop',
            'OFFLINE', pune_id, 'Training Room C',
            '2027-01-12 10:00+05:30', '2027-01-12 17:00+05:30', 30, 7.00, 'NOT_STARTED', 'SCHEDULED')
    RETURNING session_id INTO si1;

    INSERT INTO sessions (course_id, trainer_id, title, description, training_mode, location_id, venue,
                          start_at, end_at, capacity, duration_hours, progress_status, status)
    VALUES (NULL, t2, 'React Hooks Deep Dive',
            'useState, useEffect, useContext, useMemo and custom hooks',
            'OFFLINE', chennai_id, 'Lab B',
            '2027-01-19 11:00+05:30', '2027-01-19 16:00+05:30', 25, 5.00, 'NOT_STARTED', 'SCHEDULED')
    RETURNING session_id INTO si2;

    INSERT INTO sessions (course_id, trainer_id, title, description, training_mode, location_id, venue,
                          start_at, end_at, capacity, duration_hours, progress_status, status)
    VALUES (NULL, t3, 'Cybersecurity Essentials',
            'Threat landscape, OWASP Top 10 and secure coding basics',
            'OFFLINE', noida_id, 'Seminar Hall',
            '2027-01-26 10:00+05:30', '2027-01-26 17:00+05:30', 35, 7.00, 'NOT_STARTED', 'SCHEDULED')
    RETURNING session_id INTO si3;

    INSERT INTO sessions (course_id, trainer_id, title, description, training_mode, location_id, venue,
                          start_at, end_at, capacity, duration_hours, progress_status, status)
    VALUES (NULL, t4, 'AWS Cloud Overview',
            'Introduction to AWS: IAM, EC2, S3, RDS and pricing basics',
            'OFFLINE', ahmedabad_id, 'Training Centre',
            '2027-02-02 10:00+05:30', '2027-02-02 15:00+05:30', 30, 5.00, 'NOT_STARTED', 'SCHEDULED')
    RETURNING session_id INTO si4;

    INSERT INTO sessions (course_id, trainer_id, title, description, training_mode, location_id, venue,
                          start_at, end_at, capacity, duration_hours, progress_status, status)
    VALUES (NULL, t2, 'TypeScript Generics & Decorators',
            'Advanced TypeScript: generics, decorators, utility types and declaration merging',
            'OFFLINE', mumbai_id, 'Lab A',
            '2027-02-09 11:00+05:30', '2027-02-09 16:00+05:30', 25, 5.00, 'NOT_STARTED', 'SCHEDULED')
    RETURNING session_id INTO si5;

    INSERT INTO sessions (course_id, trainer_id, title, description, training_mode, location_id, venue,
                          start_at, end_at, capacity, duration_hours, progress_status, status, meeting_url)
    VALUES (NULL, t1, 'GraphQL Fundamentals',
            'Schema design, resolvers, queries, mutations and subscriptions with Apollo',
            'ONLINE', NULL, NULL,
            '2027-02-16 10:00+05:30', '2027-02-16 14:00+05:30', 50, 4.00, 'NOT_STARTED', 'SCHEDULED',
            'https://teams.microsoft.com/l/meetup-join/graphql-fundamentals-2027')
    RETURNING session_id INTO si6;

    INSERT INTO sessions (course_id, trainer_id, title, description, training_mode, location_id, venue,
                          start_at, end_at, capacity, duration_hours, progress_status, status, meeting_url)
    VALUES (NULL, t2, 'Microservices with Spring Cloud',
            'Service discovery, API gateway, circuit breakers and distributed tracing',
            'ONLINE', NULL, NULL,
            '2027-02-23 10:00+05:30', '2027-02-23 16:00+05:30', 40, 6.00, 'NOT_STARTED', 'SCHEDULED',
            'https://teams.microsoft.com/l/meetup-join/microservices-spring-2027')
    RETURNING session_id INTO si7;

    -- No enrollments seeded — enroll via the API from the frontend.

    -- =========================================================================
    -- SESSION MATERIALS
    -- =========================================================================

    -- coh1 s1: Java Basics - Intro & Setup
    INSERT INTO session_materials (session_id, title, material_url, material_type, sort_order)
    VALUES (s1, 'JDK Setup Guide',          'https://docs.example.com/java/jdk-setup.pdf',       'DOCUMENT', 1),
           (s1, 'Java Basics Slides',        'https://docs.example.com/java/intro-slides.pdf',    'SLIDE',    2),
           (s1, 'Java in 100 Seconds',       'https://www.youtube.com/watch?v=l9AzO1FMgM8',       'VIDEO',    3);

    -- coh1 s2: OOP Fundamentals
    INSERT INTO session_materials (session_id, title, material_url, material_type, sort_order)
    VALUES (s2, 'OOP Concepts Cheatsheet',  'https://docs.example.com/java/oop-cheatsheet.pdf',  'DOCUMENT', 1),
           (s2, 'OOP Deep Dive Slides',      'https://docs.example.com/java/oop-slides.pdf',      'SLIDE',    2);

    -- coh2 s6: Spring Boot - Project Setup
    INSERT INTO session_materials (session_id, title, material_url, material_type, sort_order)
    VALUES (s6, 'Spring Initializr Walkthrough', 'https://docs.example.com/spring/setup.pdf',    'DOCUMENT', 1),
           (s6, 'Spring Boot Reference Docs',    'https://docs.spring.io/spring-boot/docs/current/reference/html/', 'LINK', 2),
           (s6, 'Spring Boot Quickstart Video',  'https://www.youtube.com/watch?v=9SGDpanrc8U',  'VIDEO',    3);

    -- coh5 s19: Docker - Containers & Images
    INSERT INTO session_materials (session_id, title, material_url, material_type, sort_order)
    VALUES (s19, 'Docker Official Docs',       'https://docs.docker.com/get-started/',            'LINK',     1),
           (s19, 'Dockerfile Reference Sheet',  'https://docs.example.com/docker/dockerfile.pdf', 'DOCUMENT', 2),
           (s19, 'Container Concepts Slides',   'https://docs.example.com/docker/containers.pdf', 'SLIDE',    3),
           (s19, 'Docker in 100 Seconds',       'https://www.youtube.com/watch?v=Gjnup-PuquQ',   'VIDEO',    4);

    -- si1: Python for Data Analysis (OFFLINE event)
    INSERT INTO session_materials (session_id, title, material_url, material_type, sort_order)
    VALUES (si1, 'pandas Cheatsheet',          'https://docs.example.com/python/pandas-cheat.pdf','DOCUMENT', 1),
           (si1, 'Workshop Slides',             'https://docs.example.com/python/da-slides.pdf',  'SLIDE',    2),
           (si1, 'numpy Quickstart',            'https://numpy.org/doc/stable/user/quickstart.html','LINK',   3);

    -- si6: GraphQL Fundamentals (ONLINE event)
    INSERT INTO session_materials (session_id, title, material_url, material_type, sort_order)
    VALUES (si6, 'GraphQL Official Docs',       'https://graphql.org/learn/',                     'LINK',     1),
           (si6, 'Apollo Client Guide',          'https://docs.example.com/graphql/apollo.pdf',   'DOCUMENT', 2),
           (si6, 'GraphQL in 100 Seconds',       'https://www.youtube.com/watch?v=eIQh02xuVw4',   'VIDEO',    3),
           (si6, 'Schema Design Slides',         'https://docs.example.com/graphql/schema.pdf',   'SLIDE',    4);

    -- si7: Microservices with Spring Cloud (ONLINE event)
    INSERT INTO session_materials (session_id, title, material_url, material_type, sort_order)
    VALUES (si7, 'Spring Cloud Docs',           'https://spring.io/projects/spring-cloud',        'LINK',     1),
           (si7, 'Microservices Patterns PDF',   'https://docs.example.com/microservices/patterns.pdf','DOCUMENT',2),
           (si7, 'Circuit Breaker Slides',       'https://docs.example.com/microservices/resilience.pdf','SLIDE',3);

    -- Give every remaining seeded session and event a guide and slide deck.
    -- Sessions above with curated materials keep those materials unchanged.
    INSERT INTO session_materials (session_id, title, material_url, material_type, sort_order)
    SELECT s.session_id,
           s.title || ' — Session Guide',
           'https://docs.example.com/session-guides/' || s.session_id || '.pdf',
           'DOCUMENT', 1
    FROM sessions s
    WHERE NOT EXISTS (
        SELECT 1 FROM session_materials sm WHERE sm.session_id = s.session_id
    );

    INSERT INTO session_materials (session_id, title, material_url, material_type, sort_order)
    SELECT s.session_id,
           s.title || ' — Workshop Slides',
           'https://docs.example.com/session-slides/' || s.session_id || '.pdf',
           'SLIDE', 2
    FROM sessions s
    WHERE EXISTS (
        SELECT 1 FROM session_materials sm WHERE sm.session_id = s.session_id
          AND sm.material_url = 'https://docs.example.com/session-guides/' || s.session_id || '.pdf'
    );

END;
$$;
