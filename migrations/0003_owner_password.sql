-- Password changed from the dashboard (PBKDF2 hash). While this row is absent, the OWNER_PASSWORD secret is used.
CREATE TABLE IF NOT EXISTS owner_auth (id INTEGER PRIMARY KEY CHECK (id = 1), salt TEXT NOT NULL, hash TEXT NOT NULL, updated_at INTEGER NOT NULL);
-- Pending change, waiting for the code sent by e-mail. Holds the new password's hash only, never the password.
CREATE TABLE IF NOT EXISTS pw_requests (id TEXT PRIMARY KEY, code_hash TEXT NOT NULL, salt TEXT NOT NULL, hash TEXT NOT NULL, email_idx INTEGER NOT NULL, attempts INTEGER NOT NULL DEFAULT 0, expires_at INTEGER NOT NULL);
