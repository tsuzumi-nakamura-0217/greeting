import { NextResponse, type NextRequest } from "next/server";
import { httpsRedirectUrl } from "@/lib/https";

// workers.dev は http でも開けてしまう。http だと Google ログインの
// リダイレクト URI が一致せず、Secure な Cookie も使えないので、常に https へ転送する。
export function proxy(request: NextRequest) {
  const to = httpsRedirectUrl(request.url);
  if (to) return NextResponse.redirect(to, 308);
  return NextResponse.next();
}
