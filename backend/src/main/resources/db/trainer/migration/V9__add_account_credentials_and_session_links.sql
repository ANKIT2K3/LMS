-- Keep existing user IDs and credentials when upgrading a Trainer database.
ALTER TABLE users ADD COLUMN IF NOT EXISTS password_hash VARCHAR(255);

-- Older Trainer databases may already have this column from Hibernate.
ALTER TABLE sessions ADD COLUMN IF NOT EXISTS meeting_url VARCHAR(1000);
