CREATE TABLE shared_activities (
  code TEXT PRIMARY KEY NOT NULL,
  payload TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL
);
