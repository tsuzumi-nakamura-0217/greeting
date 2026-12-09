-- アプリが初回アクセス時に自動で流す（lib/db.ts）。すべて IF NOT EXISTS なので何度流しても安全。

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  google_sub TEXT NOT NULL UNIQUE,
  email TEXT NOT NULL,
  name TEXT NOT NULL,
  image TEXT,
  timezone TEXT NOT NULL DEFAULT 'Asia/Tokyo',
  created_at INTEGER NOT NULL
);

-- id はセッショントークンの SHA-256（トークンそのものは保存しない）
CREATE TABLE IF NOT EXISTS sessions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);

-- 1ユーザー1日1件。local_date / local_minutes は押した瞬間のユーザーのタイムゾーン基準
CREATE TABLE IF NOT EXISTS wake_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  woke_at INTEGER NOT NULL,
  local_date TEXT NOT NULL,
  local_minutes INTEGER NOT NULL,
  timezone TEXT NOT NULL,
  UNIQUE (user_id, local_date)
);

CREATE INDEX IF NOT EXISTS idx_wake_logs_date ON wake_logs(local_date);
