import { addDays, lastNDays, type LocalDate } from "./time.ts";

export type WakeEntry = { date: LocalDate; minutes: number };

export type WakeStats = {
  /** 今日（まだなら昨日）から遡って連続で記録した日数 */
  streak: number;
  /** 今日を含む直近7日の平均起床時刻（分）。記録が無ければ null */
  avg7: number | null;
  /** 今日を含む直近30日の平均起床時刻（分） */
  avg30: number | null;
  /** 直近30日で一番早かった起床時刻（分） */
  earliest30: number | null;
  /** 累計の記録日数 */
  total: number;
};

function average(values: number[]): number | null {
  if (values.length === 0) return null;
  return values.reduce((a, b) => a + b, 0) / values.length;
}

export function computeStats(entries: WakeEntry[], today: LocalDate): WakeStats {
  const dates = new Set(entries.map((e) => e.date));

  // 今日まだ押していなくても、昨日まで続いていれば連続記録は途切れていない扱い
  let cursor = dates.has(today) ? today : addDays(today, -1);
  let streak = 0;
  while (dates.has(cursor)) {
    streak++;
    cursor = addDays(cursor, -1);
  }

  const within = (days: number) => {
    const from = addDays(today, -(days - 1));
    return entries.filter((e) => e.date >= from && e.date <= today).map((e) => e.minutes);
  };
  const last30 = within(30);

  return {
    streak,
    avg7: average(within(7)),
    avg30: average(last30),
    earliest30: last30.length ? Math.min(...last30) : null,
    total: dates.size,
  };
}

/** 直近 days 日分を1日1点に並べる（記録の無い日は null） */
export function toDailySeries(
  entries: WakeEntry[],
  end: LocalDate,
  days: number,
): { date: LocalDate; minutes: number | null }[] {
  const byDate = new Map(entries.map((e) => [e.date, e.minutes]));
  return lastNDays(end, days).map((date) => ({ date, minutes: byDate.get(date) ?? null }));
}
