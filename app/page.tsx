import Link from "next/link";
import { Avatar } from "@/components/Avatar";
import { StatTiles } from "@/components/StatTiles";
import { WakeButton } from "@/components/WakeButton";
import { WakeChart } from "@/components/WakeChart";
import { getCurrentUser } from "@/lib/auth";
import { getEveryoneSummary } from "@/lib/everyone";
import { formatMinutes } from "@/lib/time";
import { toDailySeries } from "@/lib/stats";

// ログインユーザーごとに内容が変わるので、キャッシュせず毎回描画する
export const dynamic = "force-dynamic";

export default async function Home({ searchParams }: { searchParams: Promise<{ login_error?: string }> }) {
  const user = await getCurrentUser();
  if (!user) return <Landing loginError={Boolean((await searchParams).login_error)} />;

  const everyone = await getEveryoneSummary(400);
  const me = everyone.find((s) => s.user.id === user.id)!;
  const series = toDailySeries(me.entries, me.today, 30);
  const awake = everyone.filter((s) => s.todayMinutes !== null);

  return (
    <div className="space-y-8">
      <WakeButton todayMinutes={me.todayMinutes} name={user.name} />

      <StatTiles stats={me.stats} />

      <section className="rounded-2xl border border-line bg-surface p-5">
        <div className="mb-4 flex items-baseline justify-between">
          <h2 className="font-semibold">直近30日の起床時刻</h2>
          <Link href={`/users/${user.id}`} className="text-sm text-ink-2 hover:text-ink">
            もっと見る →
          </Link>
        </div>
        <WakeChart
          points={series}
          average={me.stats.avg30}
          averageLabel="30日平均"
          label="直近30日の起床時刻の推移。上ほど早い時刻"
        />
      </section>

      <section className="rounded-2xl border border-line bg-surface p-5">
        <div className="mb-4 flex items-baseline justify-between">
          <h2 className="font-semibold">
            みんなの今日 <span className="text-sm font-normal text-ink-2">{awake.length}/{everyone.length}人が起床</span>
          </h2>
          <Link href="/everyone" className="text-sm text-ink-2 hover:text-ink">
            みんなの記録 →
          </Link>
        </div>
        <ol className="divide-y divide-line">
          {everyone.map((s, i) => (
            <li key={s.user.id}>
              <Link href={`/users/${s.user.id}`} className="flex items-center gap-3 py-2.5 hover:bg-page">
                <span className="w-6 text-right text-sm text-ink-2" style={{ fontVariantNumeric: "tabular-nums" }}>
                  {s.todayMinutes !== null ? i + 1 : ""}
                </span>
                <Avatar user={s.user} size={32} />
                <span className="min-w-0 flex-1 truncate">
                  {s.user.name}
                  {s.user.id === user.id && <span className="ml-1 text-xs text-ink-2">（あなた）</span>}
                </span>
                {s.stats.streak > 1 && <span className="text-xs text-ink-2">{s.stats.streak}日連続</span>}
                <span
                  className={`w-16 text-right ${s.todayMinutes !== null ? "font-semibold" : "text-sm text-ink-2"}`}
                  style={{ fontVariantNumeric: "tabular-nums" }}
                >
                  {s.todayMinutes !== null ? formatMinutes(s.todayMinutes) : "まだ…"}
                </span>
              </Link>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}

function Landing({ loginError }: { loginError: boolean }) {
  return (
    <div className="flex flex-col items-center py-16 text-center">
      <h1 className="text-4xl font-bold sm:text-5xl">おはようログ</h1>
      <p className="mt-4 max-w-md leading-7 text-ink-2">
        朝起きたらボタンをひと押し。起床時刻が毎日たまって、グラフで振り返れます。仲間の起床時刻も見えるので、早起きが続きます。
      </p>
      {loginError && (
        <p role="alert" className="mt-6 text-sm text-red-600">
          ログインに失敗しました。もう一度お試しください。
        </p>
      )}
      {/* API ルートへの遷移なので Link ではなく a タグ */}
      <a
        href="/api/auth/google"
        className="mt-8 inline-flex items-center gap-3 rounded-full border border-line bg-surface px-6 py-3 font-medium shadow-sm transition hover:shadow-md"
      >
        <GoogleIcon />
        Google でログイン
      </a>
    </div>
  );
}

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
      <path
        fill="#FFC107"
        d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"
      />
      <path
        fill="#FF3D00"
        d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"
      />
      <path
        fill="#4CAF50"
        d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"
      />
      <path
        fill="#1976D2"
        d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"
      />
    </svg>
  );
}
