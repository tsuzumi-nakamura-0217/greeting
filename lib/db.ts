import { env } from "cloudflare:workers";
import schemaSql from "../migrations/0001_init.sql?raw";

let ready: Promise<void> | null = null;

function ensureSchema(db: D1Database): Promise<void> {
  if (!ready) {
    const statements = schemaSql
      .split("\n")
      .filter((line) => !line.trim().startsWith("--"))
      .join("\n")
      .split(";")
      .map((s) => s.trim())
      .filter(Boolean);
    ready = db
      .batch(statements.map((s) => db.prepare(s)))
      .then(() => undefined)
      .catch((err) => {
        ready = null; // 失敗したら次のリクエストで再試行
        throw err;
      });
  }
  return ready;
}

/** スキーマ作成済みの D1 を返す */
export async function getDb(): Promise<D1Database> {
  await ensureSchema(env.DB);
  return env.DB;
}
