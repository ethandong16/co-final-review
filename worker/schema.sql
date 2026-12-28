CREATE TABLE IF NOT EXISTS profiles (
  id TEXT PRIMARY KEY,
  digest TEXT NOT NULL UNIQUE,
  version INTEGER NOT NULL DEFAULT 0,
  payload TEXT NOT NULL DEFAULT '{}',
  updated INTEGER NOT NULL DEFAULT (unixepoch())
);

CREATE INDEX IF NOT EXISTS idx_profiles_updated ON profiles(updated);
