CREATE TABLE user_roles (
    user_id BIGINT NOT NULL REFERENCES users (user_id) ON DELETE CASCADE,
    role_id BIGINT NOT NULL REFERENCES roles (role_id),
    PRIMARY KEY (user_id, role_id)
);

INSERT INTO user_roles (user_id, role_id)
SELECT user_id, role_id FROM users;

CREATE INDEX user_roles_role_idx ON user_roles (role_id);
CREATE INDEX users_email_ci_idx ON users (LOWER(email));

ALTER TABLE users DROP COLUMN role_id;
