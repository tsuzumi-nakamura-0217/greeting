import { OAUTH_STATE_COOKIE, OAUTH_VERIFIER_COOKIE, randomToken, serializeCookie } from "@/lib/auth";
import { buildAuthorizationUrl } from "@/lib/google";

// 「Google でログイン」→ Google の同意画面へリダイレクト
export async function GET(request: Request) {
  const state = randomToken();
  const verifier = randomToken(48);
  const url = await buildAuthorizationUrl(request, state, verifier);
  const secure = new URL(request.url).protocol === "https:";

  const headers = new Headers({ location: url.toString() });
  headers.append("set-cookie", serializeCookie(OAUTH_STATE_COOKIE, state, { maxAge: 600, secure }));
  headers.append("set-cookie", serializeCookie(OAUTH_VERIFIER_COOKIE, verifier, { maxAge: 600, secure }));
  return new Response(null, { status: 302, headers });
}
