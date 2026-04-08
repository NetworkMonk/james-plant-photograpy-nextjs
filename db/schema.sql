CREATE TABLE IF NOT EXISTS collections (
  id          TEXT PRIMARY KEY,
  label       TEXT NOT NULL,
  sort_order  INTEGER DEFAULT 0,
  created_at  TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS photos (
  id            TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  r2_key        TEXT NOT NULL UNIQUE,
  collection_id TEXT REFERENCES collections(id) ON DELETE SET NULL,
  sort_order    INTEGER DEFAULT 0,
  in_slideshow  INTEGER DEFAULT 0 CHECK (in_slideshow IN (0, 1)),
  alt_text      TEXT,
  created_at    TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_photos_collection
  ON photos(collection_id, sort_order);

CREATE INDEX IF NOT EXISTS idx_photos_slideshow
  ON photos(in_slideshow);
