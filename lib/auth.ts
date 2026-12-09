import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getDb } from "./db";
import type { User } from "./queries";

export const SESSION_COOKIE = "session";
export const OAUTH_STATE_COOKIE = "oauth_state";
export const OAUTH_VERIFIER_COOKIE = "oauth_verifier";
const SESSION_TTL_MS = 90 * 24 * 60 * 60 * 1000;

function toHex(buf: ArrayBuffer): string {
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export function randomToken(bytes = 32): string {
  const arr = crypto.getRandomValues(new Uint8Array(bytes));
  return btoa(String.fromCharCode(...arr)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

async function hashToken(token: string): Promise<string> {
  return toHex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token)));
}

/** セッションを作り、Cookie に入れるトークンを返す */
export async function createSession(userId: string): Promise<{ token: string; maxAge: number }> {
  const db = await getDb();
  const token = randomToken();
  await db
    .prepare("INSERT INTO sessions (id, user_id, expires_at) VALUES (?, ?, ?)")
    .bind(await hashToken(token), userId, Date.now() + SESSION_TTL_MS)
    .run();
  return { token, maxAge: Math.floor(SESSION_TTL_MS / 1000) };
}

export async function deleteSession(token: string): Promise<void> {
  const db = await getDb();
  await db.prepare("DELETE FROM sessions WHERE id = ?").bind(await hashToken(token)).run();
}

async function userFromToken(token: string): Promise<User | null> {
  const db = await getDb();
  const row = await db
    .prepare(
      `SELECT u.id, u.email, u.name, u.image, u.timezone, s.expires_at
       FROM sessions s JOIN users u ON u.id = s.user_id
       WHERE s.id = ?`,
    )
    .bind(await hashToken(token))
    .first<User & { expires_at: number }>();
  if (!row || row.expires_at < Date.now()) return null;
  const { expires_at: _, ...user } = row;
  return user;
}

/** ログイン中のユーザー。未ログインなら null */
export async function getCurrentUser(): Promise<User | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  return token ? userFromToken(token) : null;
}

/** ログイン必須のページ・アクションで使う。未ログインならトップへ */
export async function requireUser(): Promise<User> {
  const user = await getCurrentUser();
  if (!user) redirect("/");
  return user;
}

type CookieOptions = { maxAge: number; secure: boolean; path?: string };

export function serializeCookie(name: string, value: string, opts: CookieOptions): string {
  return [
    `${name}=${value}`,
    `Path=${opts.path ?? "/"}`,
    `Max-Age=${opts.maxAge}`,
    "HttpOnly",
    "SameSite=Lax",
    opts.secure ? "Secure" : "",
  ]
    .filter(Boolean)
    .join("; ");
}

export function readCookie(request: Request, name: string): string | undefined {
  const header = request.headers.get("cookie") ?? "";
  for (const part of header.split(";")) {
    const [k, ...rest] = part.trim().split("=");
    if (k === name) return rest.join("=");
  }
  return undefined;
}
