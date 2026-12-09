"use client";

import Link from "next/link";
import { useState } from "react";
import { Avatar } from "@/components/Avatar";
import { formatDateWithWeekday, formatMinutes } from "@/lib/time";

export type StripRow = {
  user: { id: string; name: string; image: string | null };
  today: number | null;
  recent: { date: string; minutes: number }[];
  average: number | null;
};

type Props = { rows: StripRow[]; days: number };

type Hover = { row: number; pct: number; value: string; sub: string };

/** 1人1行で、直近の起床時刻を時刻軸の上に並べる（ストリッププロット） */
export function EveryoneStrip({ rows, days }: Props) {
  const [hover, setHover] = useState<Hover | null>(null);

  const all = rows.flatMap((r) => [
    ...r.recent.map((e) => e.minutes),
    ...(r.today !== null ? [r.today] : []),
  ]);
  const lo = all.length ? Math.max(0, Math.floor((Math.min(...all) - 15) / 60) * 60) : 5 * 60;
  let hi = all.length ? Math.min(24 * 60, Math.ceil((Math.max(...all) + 15) / 60) * 60) : 10 * 60;
  if (hi - lo < 180) hi = Math.min(24 * 60, lo + 180);
  const pct = (m: number) => ((m - lo) / (hi - lo)) * 100;
  const step = hi - lo > 8 * 60 ? 120 : 60;
  const ticks: number[] = [];
  for (let m = lo; m <= hi; m += step) ticks.push(m);

  const show = (row: number, m: number, sub: string) =>
    setHover({ row, pct: pct(m), value: formatMinutes(m), sub });

  return (
    <div>
      {/* 凡例 */}
      <div className="mb-4 flex flex-wrap gap-x-5 gap-y-1 text-xs text-ink-2">
        <span className="flex items-center gap-1.5">
          <span className="h-3 w-3 rounded-full bg-series ring-2 ring-surface" />
          今日
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full" style={{ background: "var(--series-soft)" }} />
          直近{days}日
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-3 w-0.5 bg-ink" />
          {days}日平均
        </span>
      </div>

      <div className="grid grid-cols-[minmax(6rem,9rem)_1fr] gap-x-3">
        {/* 時刻軸 */}
        <div />
        <div className="relative h-5 text-[11px] text-ink-2" style={{ fontVariantNumeric: "tabular-nums" }}>
          {ticks.map((m) => (
            <span key={m} className="absolute -translate-x-1/2" style={{ left: `${pct(m)}%` }}>
              {formatMinutes(m)}
            </span>
          ))}
        </div>

        {rows.map((r, rowIdx) => (
          <div key={r.user.id} className="contents">
            <Link
              href={`/users/${r.user.id}`}
              className="flex min-w-0 items-center gap-2 border-t border-line py-2 text-sm hover:underline"
            >
              <Avatar user={r.user} size={24} />
              <span className="truncate">{r.user.name}</span>
            </Link>
            <div className="relative h-11 border-t border-line" onPointerLeave={() => setHover(null)}>
              {ticks.map((m) => (
                <span key={m} className="absolute inset-y-0 w-px bg-grid" style={{ left: `${pct(m)}%` }} />
              ))}

              {r.recent.map((e) => (
                <span
                  key={e.date}
                  className="absolute top-1/2 flex h-6 w-6 -translate-x-1/2 -translate-y-1/2 items-center justify-center"
                  style={{ left: `${pct(e.minutes)}%` }}
                  onPointerEnter={() => show(rowIdx, e.minutes, formatDateWithWeekday(e.date))}
                >
                  <span
                    className="h-2 w-2 rounded-full ring-2 ring-surface"
                    style={{ background: "var(--series-soft)" }}
                  />
                </span>
              ))}

              {r.average !== null && (
                <span
                  className="absolute top-1/2 h-4 w-0.5 -translate-x-1/2 -translate-y-1/2 bg-ink"
                  style={{ left: `${pct(r.average)}%` }}
                />
              )}

              {r.today !== null && (
                <span
                  className="absolute top-1/2 flex h-7 w-7 -translate-x-1/2 -translate-y-1/2 items-center justify-center"
                  style={{ left: `${pct(r.today)}%` }}
                  onPointerEnter={() => show(rowIdx, r.today!, "今日")}
                >
                  <span className="h-3 w-3 rounded-full bg-series ring-2 ring-surface" />
                </span>
              )}

              {hover?.row === rowIdx && (
                <div
                  className="pointer-events-none absolute bottom-full z-10 mb-1 -translate-x-1/2 whitespace-nowrap rounded-lg border border-line bg-surface px-2.5 py-1.5 text-sm shadow-md"
                  style={{ left: `${Math.min(Math.max(hover.pct, 8), 92)}%` }}
                >
                  <span className="font-semibold">{hover.value}</span>
                  <span className="ml-2 text-xs text-ink-2">{hover.sub}</span>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
