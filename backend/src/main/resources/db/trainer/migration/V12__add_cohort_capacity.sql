ALTER TABLE courses
    ADD COLUMN capacity INTEGER CONSTRAINT courses_positive_capacity CHECK (capacity > 0);

-- Adopt the tightest limit from a cohort's active schedule and preserve all confirmed seats.
UPDATE courses c
SET capacity = GREATEST(legacy.capacity, (SELECT COUNT(*) FROM enrollments e WHERE e.course_id = c.course_id))
FROM (
    SELECT course_id, MIN(capacity) AS capacity
    FROM sessions
    WHERE course_id IS NOT NULL AND capacity IS NOT NULL AND status IN ('SCHEDULED', 'ONGOING')
    GROUP BY course_id
) legacy
WHERE c.course_id = legacy.course_id;
