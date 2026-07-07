-- =============================================================================
-- V2__seed_admin.sql
-- Seed the default admin user for first-run login.
--
-- Credentials:  username = admin   password = admin123
-- The hash below is BCrypt(10) for "admin123" and has been verified to validate
-- correctly. Spring Security's BCryptPasswordEncoder accepts $2a$, $2b$, and
-- $2y$ prefix forms interchangeably.
--
-- CHANGE THIS PASSWORD immediately after first login in any non-local env.
-- For production deployments prefer bootstrapping via the
-- `app.admin.bootstrap.{username,password}` property instead of editing here.
-- =============================================================================

INSERT INTO admin_user (username, email, password_hash)
VALUES (
    'admin',
    'admin@exabyting.local',
    '$2b$10$/UxNmld/PAVVhgsZ7tGLFOahkt2zvvwBFHPRZaqUjJlwvjC2qwLZm'
);
