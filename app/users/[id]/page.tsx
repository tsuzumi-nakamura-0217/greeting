import Link from "next/link";
import { notFound } from "next/navigation";
import { Avatar } from "@/components/Avatar";
import { StatTiles } from "@/components/StatTiles";
import { WakeChart } from "@/components/WakeChart";
import { requireUser } from "@/lib/auth";
import { getPublicUser, getWakeLogsForUser } from "@/lib/queries";
import { computeStats, toDailySeries } from "@/lib/stats";
import { todayIn } from "@/lib/time";

// ログインユーザーごとに内容が変わるので、キャッシュせず毎回描画する
export const dynamic = "force-dynamic";

const RANGES = [7, 30, 90] as const;

export default async function UserPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ range?: string }>;
}) {
  const me = await requireUser();
  const { id } = await params;
  const { range: rangeParam } = await searchParams;
  const range = RANGES.find((r) => String(r) === rangeParam) ?? 30;

  const user = await getPublicUser(id);
  if (!user) notFound();

  const logs = await getWakeLogsForUser(user.id);
  const today = todayIn(user.timezone);
  const stats = computeStats(logs, today);
  const series = toDailySeries(logs, today, range);
  const inRange = series.flatMap((p) => (p.minutes === null ? [] : [p.minutes]));
  const average = inRange.length ? inRange.reduce((a, b) => a + b, 0) / inRange.length : null;

  return (
    <div className="space-y-8">
      <div className="flex items-center gap-4">
        <Avatar user={user} size={56} />
        <div>
          <h1 className="text-2xl font-bold">{user.name}</h1>
          {user.id === me.id && <p className="text-sm text-ink-2">あなたの記録</p>}
        </div>
      </div>

      <StatTiles stats={stats} />

      <section className="rounded-2xl border border-line bg-surface p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-semibold">起床時刻の推移</h2>
          <nav className="flex rounded-lg border border-line p-0.5 text-sm" aria-label="期間">
            {RANGES.map((r) => (
              <Link
                key={r}
                href={`/users/${user.id}?range=${r}`}
                aria-current={r === range ? "page" : undefined}
                className={`rounded-md px-3 py-1 ${r === range ? "bg-page font-semibold" : "text-ink-2 hover:text-ink"}`}
              >
                {r}日
              </Link>
            ))}
          </nav>
        </div>
        <WakeChart
          points={series}
          average={average}
          averageLabel={`${range}日平均`}
          label={`${user.name}さんの直近${range}日の起床時刻の推移。上ほど早い時刻`}
        />
      </section>
    </div>
  );
}
