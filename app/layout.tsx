import type { Metadata } from "next";
import Link from "next/link";
import { Avatar } from "@/components/Avatar";
import { getCurrentUser } from "@/lib/auth";
import "./globals.css";

export const metadata: Metadata = {
  title: "おはようログ",
  description: "毎朝「起きた」を押して、起床時刻をみんなで記録するアプリ",
  icons: { icon: "/favicon.svg" },
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const user = await getCurrentUser();

  return (
    <html lang="ja">
      <body className="min-h-screen antialiased">
        <header className="border-b border-line bg-surface">
          <div className="mx-auto flex h-14 max-w-4xl items-center gap-4 whitespace-nowrap px-4 sm:gap-6">
            <Link href="/" className="flex items-center gap-2 font-bold">
              <SunIcon />
              <span className="hidden sm:inline">おはようログ</span>
            </Link>
            {user && (
              <nav className="flex gap-4 text-sm text-ink-2">
                <Link href="/" className="hover:text-ink">
                  ホーム
                </Link>
                <Link href="/everyone" className="hover:text-ink">
                  みんな
                </Link>
              </nav>
            )}
            {user && (
              <div className="ml-auto flex items-center gap-3">
                <Link href={`/users/${user.id}`} className="flex items-center gap-2 text-sm">
                  <Avatar user={user} size={28} />
                  <span className="hidden sm:inline">{user.name}</span>
                </Link>
                <form action="/api/auth/logout" method="post">
                  <button type="submit" className="text-sm text-ink-2 hover:text-ink">
                    ログアウト
                  </button>
                </form>
              </div>
            )}
          </div>
        </header>
        <main className="mx-auto max-w-4xl px-4 py-8">{children}</main>
      </body>
    </html>
  );
}

function SunIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" className="text-accent">
      <circle cx="12" cy="12" r="4.5" fill="currentColor" />
      {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
        <line
          key={deg}
          x1="12"
          y1="2.5"
          x2="12"
          y2="5"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          transform={`rotate(${deg} 12 12)`}
        />
      ))}
    </svg>
  );
}
