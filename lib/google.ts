// Google OAuth 2.0 / OpenID Connect（認可コード + PKCE）
import { env } from "cloudflare:workers";
import { publicOrigin } from "./https";

const AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth";
const TOKEN_URL = "https://oauth2.googleapis.com/token";

export const CALLBACK_PATH = "/api/auth/callback/google";

export function redirectUri(request: Request): string {
  // http で来ても、Google に登録してある https の URI を渡す
  return publicOrigin(request.url) + CALLBACK_PATH;
}

function base64url(bytes: ArrayBuffer): string {
  return btoa(String.fromCharCode(...new Uint8Array(bytes)))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

export async function codeChallenge(verifier: string): Promise<string> {
  return base64url(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier)));
}

export async function buildAuthorizationUrl(request: Request, state: string, verifier: string) {
  const url = new URL(AUTH_URL);
  url.search = new URLSearchParams({
    client_id: env.GOOGLE_CLIENT_ID,
    redirect_uri: redirectUri(request),
    response_type: "code",
    scope: "openid email profile",
    state,
    code_challenge: await codeChallenge(verifier),
    code_challenge_method: "S256",
    prompt: "select_account",
  }).toString();
  return url;
}

export type GoogleProfile = { sub: string; email: string; name: string; picture: string | null };

/** 認可コードをトークンに交換し、ID トークンからプロフィールを取り出す */
export async function exchangeCode(request: Request, code: string, verifier: string): Promise<GoogleProfile> {
  const res = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: env.GOOGLE_CLIENT_ID,
      client_secret: env.GOOGLE_CLIENT_SECRET,
      redirect_uri: redirectUri(request),
      grant_type: "authorization_code",
      code_verifier: verifier,
    }),
  });
  if (!res.ok) throw new Error(`token exchange failed: ${res.status} ${await res.text()}`);
  const { id_token } = (await res.json()) as { id_token?: string };
  if (!id_token) throw new Error("id_token missing");

  // トークンエンドポイントから TLS で直接受け取った ID トークンなので、署名検証は省略できる（OIDC Core 3.1.3.7）
  const raw = id_token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
  const payloadPart = raw + "=".repeat((4 - (raw.length % 4)) % 4);
  const bytes = Uint8Array.from(atob(payloadPart), (c) => c.charCodeAt(0));
  const claims = JSON.parse(new TextDecoder().decode(bytes)) as Record<string, unknown>;

  if (claims.aud !== env.GOOGLE_CLIENT_ID) throw new Error("aud mismatch");
  if (claims.iss !== "https://accounts.google.com" && claims.iss !== "accounts.google.com") {
    throw new Error("iss mismatch");
  }
  if (typeof claims.sub !== "string" || typeof claims.email !== "string") throw new Error("invalid claims");

  return {
    sub: claims.sub,
    email: claims.email,
    name: typeof claims.name === "string" && claims.name ? claims.name : claims.email.split("@")[0],
    picture: typeof claims.picture === "string" ? claims.picture : null,
  };
}
