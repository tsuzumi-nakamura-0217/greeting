# おはようログ

毎朝「起きた！」ボタンを押して起床時刻を記録し、グラフで振り返ったり、仲間の記録を見たりできるアプリ。

- Next.js（App Router）を [vinext](https://github.com/cloudflare/vinext) で Cloudflare Workers 上に動かしている
- データは Cloudflare D1（`users` / `sessions` / `wake_logs`）
- ログインは Google アカウント（OAuth 2.0 + PKCE を自前実装。セッションは D1 に保存）

## 画面

| パス | 内容 |
| --- | --- |
| `/` | 未ログイン: Google ログイン / ログイン済み: 起きたボタン、自分の統計とグラフ（30日）、みんなの今日の起床順 |
| `/everyone` | 全員の直近14日の起床時刻（1人1行のプロット）とランキング表 |
| `/users/[id]` | 各ユーザーの統計と推移グラフ（7 / 30 / 90日） |

起床時刻は「ボタンを押した時刻」をサーバー側で取り、ブラウザのタイムゾーンでその日の日付と時刻に変換して保存する。1人1日1件で、押し間違いは当日中なら取り消せる。

## セットアップ

### 1. Google の OAuth クライアントを作る

1. [Google Cloud Console](https://console.cloud.google.com/apis/credentials) で「OAuth クライアント ID」を作成（種類: ウェブアプリケーション）
2. 「承認済みのリダイレクト URI」に次を追加
   - ローカル: `http://localhost:5173/api/auth/callback/google`
   - 本番: `https://<デプロイ先のドメイン>/api/auth/callback/google`
3. OAuth 同意画面のスコープは `openid` / `email` / `profile` だけでよい

### 2. ローカルで動かす

```sh
npm install
cp .dev.vars.example .dev.vars   # GOOGLE_CLIENT_ID と GOOGLE_CLIENT_SECRET を書く
npm run dev                      # http://localhost:5173
```

ローカルの D1 は `.cloudflare/state` に自動で作られる。テーブルは初回アクセス時に `migrations/0001_init.sql` から自動作成される（`IF NOT EXISTS` なので何度流しても安全）。

### 3. デプロイ

```sh
npx cf auth login
npm run deploy                   # Worker と D1（greeting-db）が作られる

# Google の値を本番の secrets に登録
npx cf workers secrets update GOOGLE_CLIENT_ID --worker greeting
npx cf workers secrets update GOOGLE_CLIENT_SECRET --worker greeting
```

デプロイ後に表示される URL（`https://greeting.<アカウント>.workers.dev` など）を、Google 側のリダイレクト URI に追加する。

## スクリプト

| コマンド | 内容 |
| --- | --- |
| `npm run dev` | 開発サーバー |
| `npm run build` | 本番ビルド |
| `npm run start` | ビルド結果をローカルで動かす |
| `npm run deploy` | Cloudflare にデプロイ |
| `npm test` | 時刻計算・統計のユニットテスト（`node --test`） |
| `npm run typecheck` | バインディングの型を生成して `tsc` |

## ファイル構成

```
app/
  page.tsx                 ホーム（ログイン画面 / ダッシュボード）
  everyone/page.tsx        みんなの記録
  users/[id]/page.tsx      ユーザー別の記録
  actions.ts               起床の記録・取り消し（Server Actions）
  api/auth/...             Google ログイン・コールバック・ログアウト
components/                ボタン、グラフ（SVG 自作）、統計タイル
lib/
  auth.ts                  セッション（Cookie + D1）
  google.ts                Google OAuth
  queries.ts               D1 へのクエリ
  everyone.ts              全員分の集計
  stats.ts / time.ts       連続記録・平均・タイムゾーン計算（テストあり）
migrations/0001_init.sql   スキーマ
```

## 補足

- Google アカウントを持っていれば誰でもログインでき、ログインした人どうしで名前・アイコン・起床時刻が見える（メールアドレスは他の人には見せない）。身内だけに絞りたい場合は、`app/api/auth/callback/google/route.ts` でメールアドレスの許可リストを判定するとよい。
- スキーマを変えるときは `migrations/0002_*.sql` を追加し、`npx cf d1 migrations apply <DATABASE_ID>` で適用する運用に切り替える。
