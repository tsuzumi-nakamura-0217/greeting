import type { WakeStats } from "@/lib/stats";
import { formatMinutes } from "@/lib/time";

export function StatTiles({ stats }: { stats: WakeStats }) {
  const tiles = [
    { label: "連続記録", value: `${stats.streak}`, unit: "日" },
    { label: "直近7日の平均", value: stats.avg7 === null ? "—" : formatMinutes(stats.avg7) },
    { label: "直近30日の平均", value: stats.avg30 === null ? "—" : formatMinutes(stats.avg30) },
    { label: "累計の記録", value: `${stats.total}`, unit: "日" },
  ];
  return (
    <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {tiles.map((t) => (
        <div key={t.label} className="rounded-xl border border-line bg-surface p-4">
          <dt className="text-xs text-ink-2">{t.label}</dt>
          <dd className="mt-1 text-2xl font-semibold">
            {t.value}
            {t.unit && <span className="ml-0.5 text-sm font-normal text-ink-2">{t.unit}</span>}
          </dd>
        </div>
      ))}
    </dl>
  );
}
