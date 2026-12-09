import { getDb } from "./db";
import type { WakeEntry } from "./stats";
import { type LocalDate, toLocalParts, todayIn } from "./time";

export type User = {
  id: string;
  email: string;
  name: string;
  image: string | null;
  timezone: string;
};

/** 他のユーザーに見せる情報（メールアドレスは含めない） */
export type PublicUser = Omit<User, "email">;

export type WakeLog = WakeEntry & { userId: string; wokeAt: number };

type WakeRow = { user_id: string; local_date: string; local_minutes: number; woke_at: number };

const toWakeLog = (r: WakeRow): WakeLog => ({
  userId: r.user_id,
  date: r.local_date,
  minutes: r.local_minutes,
  wokeAt: r.woke_at,
});

export async function upsertGoogleUser(profile: {
  sub: string;
  email: string;
  name: string;
  picture: string | null;
}): Promise<string> {
  const db = await getDb();
  const row = await db
    .prepare(
      `INSERT INTO users (id, google_sub, email, name, image, created_at)
       VALUES (?, ?, ?, ?, ?, ?)
       ON CONFLICT (google_sub) DO UPDATE SET
         email = excluded.email, name = excluded.name, image = excluded.image
       RETURNING id`,
    )
    .bind(crypto.randomUUID(), profile.sub, profile.email, profile.name, profile.picture, Date.now())
    .first<{ id: string }>();
  if (!row) throw new Error("failed to upsert user");
  return row.id;
}

export async function getPublicUser(id: string): Promise<PublicUser | null> {
  const db = await getDb();
  return db
    .prepare("SELECT id, name, image, timezone FROM users WHERE id = ?")
    .bind(id)
    .first<PublicUser>();
}

export async function listPublicUsers(): Promise<PublicUser[]> {
  const db = await getDb();
  const { results } = await db
    .prepare("SELECT id, name, image, timezone FROM users ORDER BY created_at")
    .all<PublicUser>();
  return results;
}

/** 起床を記録する。今日すでに記録済みなら最初の記録をそのまま返す */
export async function recordWake(user: User, timeZone: string, now: number = Date.now()): Promise<WakeLog> {
  const db = await getDb();
  const { date, minutes } = toLocalParts(now, timeZone);
  await db.batch([
    db
      .prepare(
        `INSERT INTO wake_logs (user_id, woke_at, local_date, local_minutes, timezone)
         VALUES (?, ?, ?, ?, ?)
         ON CONFLICT (user_id, local_date) DO NOTHING`,
      )
      .bind(user.id, now, date, minutes, timeZone),
    db.prepare("UPDATE users SET timezone = ? WHERE id = ?").bind(timeZone, user.id),
  ]);
  const row = await db
    .prepare(
      "SELECT user_id, local_date, local_minutes, woke_at FROM wake_logs WHERE user_id = ? AND local_date = ?",
    )
    .bind(user.id, date)
    .first<WakeRow>();
  if (!row) throw new Error("failed to record wake");
  return toWakeLog(row);
}

/** 今日の記録を取り消す（押し間違い用） */
export async function deleteTodayWake(user: User): Promise<void> {
  const db = await getDb();
  await db
    .prepare("DELETE FROM wake_logs WHERE user_id = ? AND local_date = ?")
    .bind(user.id, todayIn(user.timezone))
    .run();
}

export async function getWakeLogsForUser(userId: string, since?: LocalDate): Promise<WakeLog[]> {
  const db = await getDb();
  const { results } = await db
    .prepare(
      `SELECT user_id, local_date, local_minutes, woke_at FROM wake_logs
       WHERE user_id = ? AND local_date >= ? ORDER BY local_date`,
    )
    .bind(userId, since ?? "0000-00-00")
    .all<WakeRow>();
  return results.map(toWakeLog);
}

export async function getAllWakeLogs(since: LocalDate): Promise<WakeLog[]> {
  const db = await getDb();
  const { results } = await db
    .prepare(
      `SELECT user_id, local_date, local_minutes, woke_at FROM wake_logs
       WHERE local_date >= ? ORDER BY local_date`,
    )
    .bind(since)
    .all<WakeRow>();
  return results.map(toWakeLog);
}
