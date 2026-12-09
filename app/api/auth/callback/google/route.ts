import {
  createSession,
  OAUTH_STATE_COOKIE,
  OAUTH_VERIFIER_COOKIE,
  readCookie,
  SESSION_COOKIE,
  serializeCookie,
} from "@/lib/auth";
import { exchangeCode } from "@/lib/google";
import { upsertGoogleUser } from "@/lib/queries";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const secure = url.protocol === "https:";
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const savedState = readCookie(request, OAUTH_STATE_COOKIE);
  const verifier = readCookie(request, OAUTH_VERIFIER_COOKIE);

  const headers = new Headers();
  // 一時 Cookie はどの結果でも消す
  headers.append("set-cookie", serializeCookie(OAUTH_STATE_COOKIE, "", { maxAge: 0, secure }));
  headers.append("set-cookie", serializeCookie(OAUTH_VERIFIER_COOKIE, "", { maxAge: 0, secure }));

  const fail = () => {
    headers.set("location", "/?login_error=1");
    return new Response(null, { status: 302, headers });
  };

  if (!code || !state || !savedState || !verifier || state !== savedState) return fail();

  try {
    const profile = await exchangeCode(request, code, verifier);
    const userId = await upsertGoogleUser(profile);
    const { token, maxAge } = await createSession(userId);
    headers.append("set-cookie", serializeCookie(SESSION_COOKIE, token, { maxAge, secure }));
    headers.set("location", "/");
    return new Response(null, { status: 302, headers });
  } catch (err) {
    console.error("Google login failed", err);
    return fail();
  }
}
