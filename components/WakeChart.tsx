"use client";

import { useEffect, useRef, useState } from "react";
import { formatDateWithWeekday, formatMinutes, formatShortDate } from "@/lib/time";

export type ChartPoint = { date: string; minutes: number | null };

type Props = {
  points: ChartPoint[];
  /** 平均線として引く値（分） */
  average: number | null;
  averageLabel: string;
  /** スクリーンリーダー向けの説明 */
  label: string;
};

const HEIGHT = 260;
const M = { top: 16, right: 20, bottom: 28, left: 44 };
// 線と重なってもラベルが読めるよう、背景色の縁取りを付ける
const HALO = { stroke: "var(--surface)", strokeWidth: 4, paintOrder: "stroke", strokeLinejoin: "round" } as const;

/** 起床時刻の推移。縦軸は上ほど早い時刻（カレンダーと同じ向き） */
export function WakeChart({ points, average, averageLabel, label }: Props) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(640);
  const [active, setActive] = useState<number | null>(null);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setWidth(Math.max(280, entry.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const n = points.length;
  const values = points.flatMap((p) => (p.minutes === null ? [] : [p.minutes]));
  if (average !== null) values.push(average);

  // 縦軸の範囲：データの前後に少し余白を取り、1時間単位に丸める（最低2時間幅）
  let lo = values.length ? Math.floor((Math.min(...values) - 20) / 60) * 60 : 5 * 60;
  let hi = values.length ? Math.ceil((Math.max(...values) + 20) / 60) * 60 : 9 * 60;
  if (hi - lo < 120) {
    const mid = (hi + lo) / 2;
    lo = Math.floor((mid - 60) / 60) * 60;
    hi = lo + 120;
  }
  lo = Math.max(0, lo);
  hi = Math.min(24 * 60, hi);

  const innerW = width - M.left - M.right;
  const innerH = HEIGHT - M.top - M.bottom;
  const band = innerW / n;
  const x = (i: number) => M.left + (i + 0.5) * band;
  const y = (m: number) => M.top + ((m - lo) / (hi - lo)) * innerH;

  const hourTicks: number[] = [];
  const tickStep = hi - lo > 6 * 60 ? 120 : 60;
  for (let m = lo; m <= hi; m += tickStep) hourTicks.push(m);

  const labelStep = Math.ceil(n / Math.max(2, Math.floor(innerW / 64)));
  const dateTicks = points.map((_, i) => i).filter((i) => (n - 1 - i) % labelStep === 0);

  // 欠けた日で線を切る
  const segments: string[] = [];
  let current = "";
  points.forEach((p, i) => {
    if (p.minutes === null) {
      if (current) segments.push(current);
      current = "";
      return;
    }
    current += `${current ? "L" : "M"}${x(i)},${y(p.minutes)}`;
  });
  if (current) segments.push(current);

  const showAllDots = n <= 45;
  const isolated = (i: number) =>
    points[i].minutes !== null && points[i - 1]?.minutes == null && points[i + 1]?.minutes == null;

  const lastIdx = points.findLastIndex((p) => p.minutes !== null);
  const activePoint = active === null ? null : points[active];

  const pick = (clientX: number) => {
    const rect = wrapRef.current?.getBoundingClientRect();
    if (!rect) return;
    const i = Math.floor((clientX - rect.left - M.left) / band);
    setActive(Math.min(n - 1, Math.max(0, i)));
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowLeft") setActive((a) => Math.max(0, (a ?? n) - 1));
    else if (e.key === "ArrowRight") setActive((a) => Math.min(n - 1, (a ?? -1) + 1));
    else return;
    e.preventDefault();
  };

  return (
    <div>
      <div ref={wrapRef} className="relative">
        <svg
          width={width}
          height={HEIGHT}
          role="img"
          aria-label={label}
          tabIndex={0}
          className="block touch-pan-y outline-none focus-visible:ring-2 focus-visible:ring-series/50"
          onPointerMove={(e) => pick(e.clientX)}
          onPointerDown={(e) => pick(e.clientX)}
          onPointerLeave={() => setActive(null)}
          onFocus={() => setActive(lastIdx >= 0 ? lastIdx : n - 1)}
          onBlur={() => setActive(null)}
          onKeyDown={onKeyDown}
        >
          {/* 横グリッドと時刻ラベル */}
          {hourTicks.map((m) => (
            <g key={m}>
              <line x1={M.left} x2={width - M.right} y1={y(m)} y2={y(m)} stroke="var(--grid)" strokeWidth={1} />
              <text
                x={M.left - 8}
                y={y(m)}
                dy="0.32em"
                textAnchor="end"
                fontSize={11}
                fill="var(--ink-2)"
                style={{ fontVariantNumeric: "tabular-nums" }}
              >
                {formatMinutes(m)}
              </text>
            </g>
          ))}

          {/* 日付ラベル */}
          {dateTicks.map((i) => (
            <text
              key={i}
              x={x(i)}
              y={HEIGHT - 8}
              textAnchor="middle"
              fontSize={11}
              fill="var(--ink-2)"
              style={{ fontVariantNumeric: "tabular-nums" }}
            >
              {formatShortDate(points[i].date)}
            </text>
          ))}

          {/* 平均線 */}
          {average !== null && (
            <g>
              <line
                x1={M.left}
                x2={width - M.right}
                y1={y(average)}
                y2={y(average)}
                stroke="var(--ink-2)"
                strokeWidth={1}
              />
              <text x={M.left + 4} y={y(average) - 6} fontSize={11} fill="var(--ink-2)" {...HALO}>
                {averageLabel} {formatMinutes(average)}
              </text>
            </g>
          )}

          {/* クロスヘア */}
          {active !== null && (
            <line
              x1={x(active)}
              x2={x(active)}
              y1={M.top}
              y2={M.top + innerH}
              stroke="var(--axis)"
              strokeWidth={1}
            />
          )}

          {segments.map((d, i) => (
            <path
              key={i}
              d={d}
              fill="none"
              stroke="var(--series)"
              strokeWidth={2}
              strokeLinejoin="round"
              strokeLinecap="round"
            />
          ))}

          {points.map((p, i) =>
            p.minutes !== null && (showAllDots || isolated(i) || i === active || i === lastIdx) ? (
              <circle
                key={p.date}
                cx={x(i)}
                cy={y(p.minutes)}
                r={i === active ? 5.5 : 4}
                fill="var(--series)"
                stroke="var(--surface)"
                strokeWidth={2}
              />
            ) : null,
          )}

          {/* 最新の記録だけ直接ラベル */}
          {lastIdx >= 0 && active === null && (
            <text
              x={x(lastIdx)}
              y={y(points[lastIdx].minutes!) - 12}
              textAnchor={lastIdx > n - 3 ? "end" : "middle"}
              fontSize={12}
              fontWeight={600}
              fill="var(--ink)"
              {...HALO}
            >
              {formatMinutes(points[lastIdx].minutes!)}
            </text>
          )}
        </svg>

        {activePoint && active !== null && (
          <div
            className="pointer-events-none absolute top-2 z-10 rounded-lg border border-line bg-surface px-3 py-2 text-sm shadow-md"
            style={{
              left: Math.min(Math.max(x(active), 70), width - 70),
              transform: "translateX(-50%)",
            }}
          >
            <div className="text-base font-semibold">
              {activePoint.minutes === null ? "記録なし" : formatMinutes(activePoint.minutes)}
            </div>
            <div className="text-xs text-ink-2">{formatDateWithWeekday(activePoint.date)}</div>
          </div>
        )}
      </div>

      <details className="mt-2 text-sm">
        <summary className="cursor-pointer text-ink-2 hover:text-ink">表で見る</summary>
        <table className="mt-2 w-full max-w-xs" style={{ fontVariantNumeric: "tabular-nums" }}>
          <tbody>
            {[...points].reverse().map((p) => (
              <tr key={p.date} className="border-b border-line">
                <td className="py-1 text-ink-2">{formatDateWithWeekday(p.date)}</td>
                <td className="py-1 text-right">{p.minutes === null ? "—" : formatMinutes(p.minutes)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </div>
  );
}
