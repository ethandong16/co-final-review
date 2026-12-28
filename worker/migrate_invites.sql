-- Safe migration from v1 (open profiles) to v2 (invite-only multi-user isolation)
ALTER TABLE profiles ADD COLUMN role TEXT NOT NULL DEFAULT 'member';
ALTER TABLE profiles ADD COLUMN label TEXT NOT NULL DEFAULT '';
ALTER TABLE profiles ADD COLUMN invite_id TEXT;
ALTER TABLE profiles ADD COLUMN created INTEGER NOT NULL DEFAULT 0;

UPDATE profiles SET created = updated WHERE created = 0;

-- Promote existing owner profile to admin
UPDATE profiles SET role = 'admin', label = '站长' WHERE id = '17810991-9d5f-4966-bc17-42895f370d6e';

CREATE TABLE IF NOT EXISTS invites (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  note TEXT NOT NULL DEFAULT '',
  max_uses INTEGER NOT NULL DEFAULT 1,
  used_count INTEGER NOT NULL DEFAULT 0,
  revoked INTEGER NOT NULL DEFAULT 0,
  expires_at INTEGER,
  created_by TEXT NOT NULL,
  created_at INTEGER NOT NULL DEFAULT (unixepoch())
);

CREATE INDEX IF NOT EXISTS idx_invites_created ON invites(created_at DESC);
