-- Keep the Learner schema and its single users.role_id relationship.
-- Profiles without credentials remain unable to log in until provisioned.
ALTER TABLE users ADD COLUMN password_hash VARCHAR(255);
