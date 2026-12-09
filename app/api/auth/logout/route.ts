import { deleteSession, readCookie, SESSION_COOKIE, serializeCookie } from "@/lib/auth";

export async function POST(request: Request) {
  const token = readCookie(request, SESSION_COOKIE);
  if (token) await deleteSession(token);

  const secure = new URL(request.url).protocol === "https:";
  const headers = new Headers({ location: "/" });
  headers.append("set-cookie", serializeCookie(SESSION_COOKIE, "", { maxAge: 0, secure }));
  // フォーム POST からのリダイレクトなので 303 で GET に切り替える
  return new Response(null, { status: 303, headers });
}
