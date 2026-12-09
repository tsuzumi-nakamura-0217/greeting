import Link from "next/link";
import { Avatar } from "@/components/Avatar";
import { EveryoneStrip, type StripRow } from "@/components/EveryoneStrip";
import { requireUser } from "@/lib/auth";
import { getEveryoneSummary } from "@/lib/everyone";
import { addDays, formatMinutes } from "@/lib/time";

// ログインユーザーごとに内容が変わるので、キャッシュせず毎回描画する
export const dynamic = "force-dynamic";

const DAYS = 14;

export default async function EveryonePage() {
  await requireUser();
  const everyone = await getEveryoneSummary(400);

  const rows: StripRow[] = everyone.map((s) => {
    const from = addDays(s.today, -(DAYS - 1));
    const inRange = s.entries.filter((e) => e.date >= from && e.date <= s.today);
    return {
      user: s.user,
      today: s.todayMinutes,
      recent: inRange.filter((e) => e.date !== s.today),
      average: inRange.length ? inRange.reduce((a, e) => a + e.minutes, 0) / inRange.length : null,
    };
  });

  const fmt = (m: number | null) => (m === null ? "—" : formatMinutes(m));

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-bold">みんなの記録</h1>

      <section className="rounded-2xl border border-line bg-surface p-5">
        <h2 className="mb-1 font-semibold">直近{DAYS}日の起床時刻</h2>
        <p className="mb-4 text-sm text-ink-2">左ほど早起き。点にカーソルを合わせると日付が出ます。</p>
        <EveryoneStrip rows={rows} days={DAYS} />
      </section>

      <section className="overflow-x-auto rounded-2xl border border-line bg-surface p-5">
        <h2 className="mb-4 font-semibold">ランキング</h2>
        <table className="w-full min-w-[30rem] whitespace-nowrap text-sm" style={{ fontVariantNumeric: "tabular-nums" }}>
          <thead className="text-left text-xs text-ink-2">
            <tr>
              <th className="pb-2 font-normal">名前</th>
              <th className="pb-2 pl-3 text-right font-normal">今日</th>
              <th className="pb-2 pl-3 text-right font-normal">連続</th>
              <th className="pb-2 pl-3 text-right font-normal">7日平均</th>
              <th className="pb-2 pl-3 text-right font-normal">30日平均</th>
              <th className="pb-2 pl-3 text-right font-normal">累計</th>
            </tr>
          </thead>
          <tbody>
            {everyone.map((s) => (
              <tr key={s.user.id} className="border-t border-line">
                <td className="py-2">
                  <Link href={`/users/${s.user.id}`} className="flex items-center gap-2 hover:underline">
                    <Avatar user={s.user} size={24} />
                    <span className="truncate">{s.user.name}</span>
                  </Link>
                </td>
                <td className="py-2 pl-3 text-right font-semibold">{fmt(s.todayMinutes)}</td>
                <td className="py-2 pl-3 text-right">{s.stats.streak}日</td>
                <td className="py-2 pl-3 text-right">{fmt(s.stats.avg7)}</td>
                <td className="py-2 pl-3 text-right">{fmt(s.stats.avg30)}</td>
                <td className="py-2 pl-3 text-right">{s.stats.total}日</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
