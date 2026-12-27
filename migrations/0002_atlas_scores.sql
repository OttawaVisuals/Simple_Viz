CREATE TABLE IF NOT EXISTS atlas_scores (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  day TEXT NOT NULL,
  points INTEGER NOT NULL,
  marks TEXT NOT NULL,
  name TEXT NOT NULL,
  player_key TEXT NOT NULL,
  network_key TEXT NOT NULL,
  submitted_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  UNIQUE (day, player_key)
);

CREATE INDEX IF NOT EXISTS atlas_scores_board
  ON atlas_scores (day, points DESC, submitted_at);

CREATE INDEX IF NOT EXISTS atlas_scores_network
  ON atlas_scores (day, network_key);
