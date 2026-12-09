import { bindings, defineConfig, defineWorker } from "cf/config";

export default defineConfig({
  worker: defineWorker({
    name: "greeting",
    entrypoint: "vinext/server/fetch-handler",
    compatibilityDate: "2026-12-09",
    compatibilityFlags: ["nodejs_compat"],
    assets: {
      htmlHandling: "none",
      notFoundHandling: "none",
      runWorkerFirst: ["/*", "!/_next/static/*", "!/*/_next/static/*"],
    },
    env: {
      ASSETS: bindings.assets(),
      // ユーザー・セッション・起床ログを保存する D1。初回デプロイ時に自動作成される。
      DB: bindings.d1({ name: "greeting-db" }),
      // Google Cloud Console で発行した OAuth クライアントの値。
      // ローカルでは .dev.vars に、本番では secrets として設定する。
      GOOGLE_CLIENT_ID: bindings.secret(),
      GOOGLE_CLIENT_SECRET: bindings.secret(),
    },
  }),
});
