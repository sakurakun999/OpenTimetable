# OpenTimetable

> 学校・教育機関・グループ向けのセルフホスト型リアルタイム時間割アプリ

OpenTimetable は、授業や予定の時間割をスマートフォン・PC から直感的に閲覧・管理できるオープンソースのフルスタック Web アプリケーションです。

Cloudflare Workers（無料枠）と Supabase（無料枠）だけで運用でき、環境変数なしでもローカルのデモモードで即座に動作を確認できます。

- **オンラインデモ (GitHub Pages)**: https://sakurakun999.github.io/OpenTimetable/
  - 閲覧画面・管理画面・特別時程・週末自動シフト・時刻シミュレーションをブラウザ上だけで体験できます（編集内容は `localStorage` に一時保存）。

---

## 主な特徴

- **迷わず見られる時間割ビュー（`/`）**
  - 週間表示・今日（日別）表示のワンタップ切替、連続コマの自動連結表示
  - 現在進行中の授業ハイライト、残り時間・次授業カウントダウンと進捗バー
  - 今週・翌週の 2 週間管理、週末の次週自動シフト、土曜授業の動的表示
  - オフライン対応 PWA（Workbox による Service Worker キャッシュ）
- **スマホでも快適な管理コンソール（`/admin`）**
  - Supabase Auth による管理者認証と Row Level Security (RLS)
  - モバイル向け日別編集ビュー、マウス・タッチ対応の複数選択＆一括編集
  - 規定時程（50/45/40 分）・一括計算・時限別カスタムの 3 モード時程設定
  - 週次自動ロールオーバー、JSON エクスポート / インポートによるバックアップ復元
- **1 ファイルで簡単にカスタマイズ**
  - [src/config/site.ts](src/config/site.ts) にサイト名・開始時刻・時限数・祝日設定・教科カラー・初期サンプル時間割を集約
- **高速・軽量な配信設計**
  - 公開画面は Cloudflare Worker のエッジキャッシュ付き `GET /api/lessons` から取得し、クライアント初期バンドルから Supabase SDK を排除

---

## 技術スタック

| レイヤー | 技術 |
| :--- | :--- |
| **Frontend** | React 19, TypeScript 6, Vite 8, Tailwind CSS v4, React Router v7, Lucide React |
| **Edge / Hosting** | Cloudflare Workers (`cf` CLI, `cloudflare.config.ts`, `@cloudflare/vite-plugin` v2) |
| **Database & Auth** | Supabase (PostgreSQL, Auth, Row Level Security) |
| **PWA** | Workbox (`workbox-build`, `scripts/build-pwa.ts`) |

---

## クイックスタート

### 1. ローカルで即座に試す（デモモード）

Supabase の設定なしでも、サンプル時間割でそのまま起動できます。

```bash
git clone https://github.com/sakurakun999/OpenTimetable.git
cd OpenTimetable
npm install
npm run dev
```

### 2. 自分の学校・団体向けにカスタマイズする

[src/config/site.ts](src/config/site.ts) を編集するだけで基本設定を変更できます。

- `siteName` / `pageTitle` / `footerText`: 表示名・フッター
- `schedule`: 1 限開始時刻・授業分数・休憩分数・昼休み・最大時限数・祝日自動空きコマ化 ON/OFF
- `subjectColorRules`: 教科ごとの色分けルール
- `defaultLessons`: 初期サンプル時間割

### 3. Supabase をセットアップする

1. Supabase プロジェクトを作成します。
2. **Authentication > Providers > Email** で **Allow new users to sign up** を **OFF** にし、**Authentication > Users** から管理者ユーザーを手動作成します。
3. **SQL Editor** で [`supabase/migrations/20261230000000_init_schema.sql`](supabase/migrations/20261230000000_init_schema.sql) を実行します。
4. 環境変数ファイルを作成します。

```bash
cp .env.example .env.local
cp .dev.vars.example .dev.vars
```

- `.env.local` に `VITE_SUPABASE_URL` と `VITE_SUPABASE_ANON_KEY` を設定
- `.dev.vars` に `SUPABASE_URL` と `SUPABASE_ANON_KEY` を設定

### 4. Cloudflare Workers へデプロイする

1. 本番ビルドのクライアント用環境変数（`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`）を `.env.production.local` または CI 環境変数に用意します。
2. Cloudflare Workers の Secrets として `SUPABASE_URL` と `SUPABASE_ANON_KEY` を登録します。
3. 独自ドメインを使う場合は [cloudflare.config.ts](cloudflare.config.ts) の `domains` を設定します。
4. デプロイを実行します。

```bash
npm run deploy
```

---

## v1.0.0 からの移行

v2.0.0 では旧外部同期 API キー機構（`ADMIN_API_KEY` / `sync_audit_logs`）および公開 API・WebMCP・ウィジェット機能を廃止し、`cf` CLI 基盤へ移行しています。

1. Supabase SQL Editor で [`supabase/migrations/20261230000001_migrate_v1_to_v2.sql`](supabase/migrations/20261230000001_migrate_v1_to_v2.sql) を実行してください。
2. Cloudflare Workers の環境変数から不要になった `ADMIN_API_KEY` を削除してください。
3. `npm install` を実行し、`npm run deploy`（`cf deploy`）で再デプロイしてください。

---

## コマンド一覧

```bash
npm run dev      # cf dev でローカル開発サーバーを起動
npm run lint     # ESLint チェック
npm run build    # TypeScript 型チェック & cf build（PWA sw.js 生成含む）
npm run preview  # ビルド後のローカルプレビュー
npm run deploy   # TypeScript 型チェック & cf deploy で本番デプロイ
```

---

## ライセンス

本プロジェクトは **GNU Affero General Public License v3.0 (AGPL-3.0)** のもとで公開されています。詳細は [LICENSE](LICENSE) をご確認ください。
