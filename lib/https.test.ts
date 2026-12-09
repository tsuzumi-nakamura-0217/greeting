import { test } from "node:test";
import assert from "node:assert/strict";
import { httpsRedirectUrl, publicOrigin } from "./https.ts";

test("httpsRedirectUrl: 本番の http はパスとクエリを保ったまま https へ", () => {
  assert.equal(
    httpsRedirectUrl("http://greeting.example.workers.dev/users/abc?range=90"),
    "https://greeting.example.workers.dev/users/abc?range=90",
  );
});

test("httpsRedirectUrl: https やローカル開発はそのまま", () => {
  assert.equal(httpsRedirectUrl("https://greeting.example.workers.dev/"), null);
  assert.equal(httpsRedirectUrl("http://localhost:5173/"), null);
  assert.equal(httpsRedirectUrl("http://127.0.0.1:5173/"), null);
});

test("publicOrigin: 本番は http で来ても https、ローカルは http のまま", () => {
  assert.equal(publicOrigin("http://greeting.example.workers.dev/api/auth/google"), "https://greeting.example.workers.dev");
  assert.equal(publicOrigin("https://greeting.example.workers.dev/api/auth/google"), "https://greeting.example.workers.dev");
  assert.equal(publicOrigin("http://localhost:5173/api/auth/google"), "http://localhost:5173");
});
