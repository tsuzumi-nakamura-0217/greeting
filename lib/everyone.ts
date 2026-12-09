import { getAllWakeLogs, listPublicUsers, type PublicUser } from "./queries";
import { computeStats, type WakeEntry, type WakeStats } from "./stats";
import { addDays, todayIn } from "./time";

export type UserSummary = {
  user: PublicUser;
  /** そのユーザーのタイムゾーンでの今日 */
  today: string;
  todayMinutes: number | null;
  stats: WakeStats;
  entries: WakeEntry[];
};

/**
 * 全ユーザーの直近 historyDays 日分の記録をまとめる。
 * 早く起きた順（今日まだの人は後ろ）に並べて返す。
 */
export async function getEveryoneSummary(historyDays: number): Promise<UserSummary[]> {
  // タイムゾーン差で「今日」がずれても足りるよう、1日多めに取る
  const since = addDays(todayIn("UTC"), -(historyDays + 1));
  const [users, logs] = await Promise.all([listPublicUsers(), getAllWakeLogs(since)]);

  const byUser = new Map<string, WakeEntry[]>();
  for (const log of logs) {
    const list = byUser.get(log.userId) ?? [];
    list.push({ date: log.date, minutes: log.minutes });
    byUser.set(log.userId, list);
  }

  const summaries = users.map((user) => {
    const entries = byUser.get(user.id) ?? [];
    const today = todayIn(user.timezone);
    return {
      user,
      today,
      todayMinutes: entries.find((e) => e.date === today)?.minutes ?? null,
      stats: computeStats(entries, today),
      entries,
    };
  });

  return summaries.sort((a, b) => {
    if (a.todayMinutes !== b.todayMinutes) {
      if (a.todayMinutes === null) return 1;
      if (b.todayMinutes === null) return -1;
      return a.todayMinutes - b.todayMinutes;
    }
    return (a.stats.avg7 ?? Infinity) - (b.stats.avg7 ?? Infinity);
  });
}
