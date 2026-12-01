-- Shared Yatzy Hall of fame (> 300) and shame (< 170).
-- Deleting only sets deleted_at, so a wiped entry can be restored:
--   UPDATE entries SET deleted_at = NULL WHERE id = '...';
CREATE TABLE IF NOT EXISTS entries (
  id         TEXT PRIMARY KEY,
  name       TEXT NOT NULL,
  score      INTEGER NOT NULL,
  date       TEXT NOT NULL,                    -- YYYY-MM-DD, the day the game was played
  mode       TEXT NOT NULL DEFAULT 'classic',  -- 'classic' or 'dry' (Dry-tzy)
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  deleted_at TEXT
);
CREATE INDEX IF NOT EXISTS entries_live ON entries (deleted_at, score);
