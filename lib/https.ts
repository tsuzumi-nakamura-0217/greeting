// 本番（workers.dev など）は http でもアクセスできてしまうため、https に寄せる。
// ローカル開発（localhost）は http のまま動かす。

const LOCAL_HOSTNAMES = new Set(["localhost", "127.0.0.1", "[::1]"]);

export function isLocalHostname(hostname: string): boolean {
  return LOCAL_HOSTNAMES.has(hostname);
}

/** http でアクセスされた本番の URL なら https 版を返す。そのままでよければ null */
export function httpsRedirectUrl(url: string): string | null {
  const u = new URL(url);
  if (u.protocol !== "http:" || isLocalHostname(u.hostname)) return null;
  u.protocol = "https:";
  return u.toString();
}

/** 本番では必ず https のオリジンを返す（Google に渡すリダイレクト URI 用） */
export function publicOrigin(url: string): string {
  const u = new URL(url);
  if (!isLocalHostname(u.hostname)) u.protocol = "https:";
  return u.origin;
}
