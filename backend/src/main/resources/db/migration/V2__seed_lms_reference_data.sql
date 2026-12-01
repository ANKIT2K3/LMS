INSERT INTO roles (role_code, role_name) VALUES
    ('ADMIN', 'Administrator'),
    ('TRAINER', 'Trainer'),
    ('LEARNER', 'Learner');

INSERT INTO lookup_types (lookup_type_id, type_code, type_name) VALUES
    (1, 'TRAINING_MODE', 'Training Mode'),
    (2, 'COURSE_STATUS', 'Course Status'),
    (3, 'PROGRESS_STATUS', 'Progress Status'),
    (4, 'SESSION_STATUS', 'Session Status'),
    (5, 'DEPARTMENT', 'Department'),
    (6, 'DESIGNATION', 'Designation');

-- Department and designation values are pending in the design.
INSERT INTO lookups (lookup_id, lookup_type_id, lookup_code, lookup_name, sort_order)
SELECT seed.lookup_id, t.lookup_type_id, seed.lookup_code, seed.lookup_name, seed.sort_order
FROM (VALUES
    (111, 'TRAINING_MODE', 'ONLINE', 'Online', 1),
    (112, 'TRAINING_MODE', 'OFFLINE', 'Offline', 2),
    (121, 'COURSE_STATUS', 'DRAFT', 'Draft', 1),
    (122, 'COURSE_STATUS', 'PUBLISHED', 'Published', 2),
    (123, 'COURSE_STATUS', 'ARCHIVED', 'Archived', 3),
    (131, 'PROGRESS_STATUS', 'NOT_STARTED', 'Not Started', 1),
    (132, 'PROGRESS_STATUS', 'IN_PROGRESS', 'In Progress', 2),
    (133, 'PROGRESS_STATUS', 'COMPLETED', 'Completed', 3),
    (141, 'SESSION_STATUS', 'SCHEDULED', 'Scheduled', 1),
    (142, 'SESSION_STATUS', 'ONGOING', 'Ongoing', 2),
    (143, 'SESSION_STATUS', 'COMPLETED', 'Completed', 3),
    (144, 'SESSION_STATUS', 'CANCELLED', 'Cancelled', 4)
) AS seed (lookup_id, type_code, lookup_code, lookup_name, sort_order)
JOIN lookup_types t ON t.type_code = seed.type_code;

ALTER TABLE lookup_types ALTER COLUMN lookup_type_id RESTART WITH 7;
-- Leave the IDs shown for pending lookup values available for approved data.
ALTER TABLE lookups ALTER COLUMN lookup_id RESTART WITH 163;
