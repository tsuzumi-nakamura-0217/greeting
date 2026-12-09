// 時刻まわりの純粋関数。サーバーでもクライアントでもテストでも使う。

export const DEFAULT_TIME_ZONE = "Asia/Tokyo";

/** "YYYY-MM-DD" 形式のローカル日付 */
export type LocalDate = string;

export function isValidTimeZone(tz: unknown): tz is string {
  if (typeof tz !== "string" || tz.length === 0 || tz.length > 64) return false;
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

/** UTC のミリ秒を、指定タイムゾーンでのローカル日付と「0時からの経過分」に変換する */
export function toLocalParts(epochMs: number, timeZone: string): { date: LocalDate; minutes: number } {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date(epochMs));
  const get = (type: Intl.DateTimeFormatPartTypes) => parts.find((p) => p.type === type)?.value ?? "00";
  return {
    date: `${get("year")}-${get("month")}-${get("day")}`,
    minutes: Number(get("hour")) * 60 + Number(get("minute")),
  };
}

export function todayIn(timeZone: string, now: number = Date.now()): LocalDate {
  return toLocalParts(now, timeZone).date;
}

/** "YYYY-MM-DD" に日数を足す（負数で引く） */
export function addDays(date: LocalDate, days: number): LocalDate {
  const [y, m, d] = date.split("-").map(Number);
  const t = new Date(Date.UTC(y, m - 1, d + days));
  return t.toISOString().slice(0, 10);
}

/** end を含む直近 count 日の日付（古い順） */
export function lastNDays(end: LocalDate, count: number): LocalDate[] {
  return Array.from({ length: count }, (_, i) => addDays(end, i - (count - 1)));
}

/** 412 -> "6:52" */
export function formatMinutes(minutes: number): string {
  const m = Math.round(minutes);
  const h = Math.floor(m / 60);
  return `${h}:${String(m % 60).padStart(2, "0")}`;
}

/** "2026-12-09" -> "12/9" */
export function formatShortDate(date: LocalDate): string {
  const [, m, d] = date.split("-").map(Number);
  return `${m}/${d}`;
}

const WEEKDAYS = ["日", "月", "火", "水", "木", "金", "土"];

/** "2026-12-09" -> "12/9(水)" */
export function formatDateWithWeekday(date: LocalDate): string {
  const [y, m, d] = date.split("-").map(Number);
  const wd = WEEKDAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
  return `${m}/${d}(${wd})`;
}
