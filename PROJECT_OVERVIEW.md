# OpenTimetable - プロジェクト概要 (PROJECT_OVERVIEW)

> OpenTimetable の仕様・技術スタック・ディレクトリ構成・データモデル・変更履歴を一元管理する参照ドキュメント。

---

## 1. プロジェクト概要

- **アプリケーション名**: OpenTimetable
- **バージョン**: `2.0.0`
- **目的**: 学校・教育機関・グループ向けの時間割を、最小限の設定でセルフホスト・閲覧・管理できる軽量なオープンソースフルスタック Web アプリケーション。
- **リポジトリ**: `https://github.com/sakurakun999/OpenTimetable`
- **ホスティング**: Cloudflare Workers (`cf` CLI / `cloudflare.config.ts` / Static Assets)
- **データベース / 認証**: Supabase (PostgreSQL / Auth / RLS)
- **ライセンス**: GNU Affero General Public License v3.0 (AGPL-3.0)

---

## 2. 技術スタック

- **Frontend**: React 19, TypeScript 6.0, Vite 8, React Router v7
- **Styling**: Tailwind CSS v4 (`@tailwindcss/vite`, CSS-first), `clsx`, `tailwind-merge`, `lucide-react` v1
- **Font**: システムフォント標準（`src/config/site.ts` で任意外部 CSS URL 指定可）
- **Edge Backend**: Cloudflare Workers (`cf` CLI, `cloudflare.config.ts`, `@cloudflare/vite-plugin` v2)
- **Database & Auth**: Supabase (`@supabase/supabase-js`, PostgreSQL, RLS)
- **PWA**: Workbox (`workbox-build` / `scripts/build-pwa.ts`)
- **Lint / CI**: ESLint 10 (`typescript-eslint` v8, `eslint-plugin-react-hooks` v7), GitHub Actions, Dependabot

---

## 3. ディレクトリ構成

- `.github/`: `workflows/ci.yml`, `workflows/pages.yml`, `dependabot.yml`
- `demo/`: GitHub Pages 向けインタラクティブデモ（`demoStore.ts`, `DemoBar.tsx`, `DemoGuide.tsx`, `mocks/` 等・本番バンドルから完全分離）
- `public/`: `favicon.svg`, `apple-touch-icon.png`, `pwa-192x192.png`, `pwa-512x512.png`, `manifest.webmanifest`, `robots.txt`
- `scripts/`: `build-pwa.ts` (Workbox による `sw.js` 生成フック)
- `supabase/migrations/`:
  - `20261230000000_init_schema.sql`: 新規導入用統合スキーマ
  - `20261230000001_migrate_v1_to_v2.sql`: v1.0.0 からの移行 SQL
- `src/`:
  - `config/site.ts`: サイト名・時程・祝日設定・教科カラー・初期サンプル時間割の単一設定ファイル
  - `components/`: `ViewScreen.tsx`, `AdminScreen.tsx`, `NotFoundScreen.tsx`
    - `view/`: `WeeklyTimetable`, `DailyTimetable`, `ActiveLessonPanel`, `TimetableHeader`, `TimetableSkeleton`
    - `admin/`: `AdminLoginForm`, `AdminTimetableEditor`, `AdminDailyEditor`, `AdminOverflowMenu`, `CellEditModal`, `DayScheduleModal`, `schedule/` (`PresetScheduleTab`, `UniformScheduleTab`, `CustomScheduleTab`)
    - `ui/`: `Dialog`, `ConfirmDialog`, `Toast`, `ErrorBoundary`, `PWAInstallPrompt`, `SmartLessonName`, `AppFooter`, `scrollLock.ts`
  - `hooks/`: `usePublicLessons`, `useLessons`, `useAuth`, `useTimetableTime`, `useDragCellSelection`, `useDarkMode`, `usePWAInstall`, `useToast`
  - `lib/`: `scheduleEngine.ts`, `dateUtils.ts`, `japaneseHolidays.ts`, `supabase.ts`, `storage.ts`, `utils.ts`
  - `types/`: `database.ts`
  - `worker/`: `routes/lessons.ts`, `middleware/rateLimit.ts`, `middleware/security.ts`, `services/lessons.ts`, `types.ts`
  - `index.ts`: Cloudflare Workers エントリポイント（`/api/lessons` および SPA アセット配信・セキュリティヘッダー制御）
  - `App.tsx`: ルーティング定義（`/`, `/admin`, `*`）

---

## 4. コア仕様

### 4.1. 閲覧画面 (`/`)
- **軽量配信 & デモモード**: `usePublicLessons` → `GET /api/lessons` により初期バンドルから Supabase SDK を排除。Worker の環境変数未設定時はサンプル時間割を返すデモモードとして動作。
- **週間 / 今日表示**: 連続同一授業の自動連結、土曜データ存在時の動的 6 日表示、曜日横 `M/D` 日付表示、デイリー左右スワイプ、カウントダウン主役パネル（`ActiveLessonPanel`）。
- **週末シフト & 未昇格救済**: 放課後〜週末の次週自動昇格表示、日曜未ロールオーバー時の自動救済。
- **PWA**: `scripts/build-pwa.ts` で主要画面をプリキャッシュし、`/api/lessons` を NetworkFirst でキャッシュ。

### 4.2. 管理画面 (`/admin`)
- **認証**: Supabase Auth による管理者ログイン（環境変数未設定時は設定ガイドを表示）。
- **編集機能**: PC 向け週間グリッド＋スマホ向け日別編集（`AdminDailyEditor`）、マウス/タッチドラッグ複数選択（`useDragCellSelection`）、時程設定モーダル（規定/一括/手動・休憩 0 分対応）。
- **週管理 & バックアップ**: 週次自動ロールオーバー（`auto_rollover_week()`）、今週→翌週複製、翌週→今週反映、汎用 JSON エクスポート/インポート。

### 4.3. データモデル & セキュリティ
- **`lessons` テーブル**: `(week_type, day_of_week, period)` ユニーク制約。`period = 0` に特別時程メタデータを格納。
- **`system_settings` テーブル**: `last_rollover_sunday` 等の運用メタデータ。
- **RLS**: `lessons` の `SELECT` のみ公開、書き込みおよび `system_settings` / `auto_rollover_week()` は `is_admin()`（`search_path` 固定）で認証済み管理者に限定。
- **HTTP セキュリティ**: 動的 CSP、`X-Frame-Options: DENY`、HSTS、未定義ルート HTTP 404（Soft-404 解消）、`/api/lessons` トークンバケット＋LRU レート制限。

---

## 5. 変更履歴

- **2026-12-30 (demo)**: GitHub Pages 向けインタラクティブデモ（`demo/`, `vite.demo.config.ts`, `tsconfig.demo.json`, `.github/workflows/pages.yml`）を追加。本番コードを変更せず `localStorage` モックと時刻シミュレーション（授業中・昼休み・放課後シフト）で閲覧画面・管理画面・導入ガイドを体験可能にした。
- **2026-12-30 (v2.0.0)**: セルフホスト向け全面刷新。`cf` CLI / Vite 8 / Tailwind CSS v4 / TypeScript 6.0 / ESLint 10 / `lucide-react` v1 へ刷新。単一設定ファイル `src/config/site.ts`・ゼロ設定デモモード・JSON バックアップ復元・`GET /api/lessons` 分離・スマホ管理 UI・`scripts/build-pwa.ts`・CI/Dependabot を導入。旧外部同期 API キー・公開 API・WebMCP・ウィジェット・オンボーディング・アプリ内更新履歴・外部フォント依存を撤廃。
- **2026-11-08 (v1.0.0)**: オープンソース初期リリース。
