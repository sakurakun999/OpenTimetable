# OpenTimetable - プロジェクト仕様・実装概要 (PROJECT_OVERVIEW)

> 本ドキュメントは、OpenTimetable の全機能・技術スタック・ディレクトリ構造・実装仕様を一箇所にまとめた参照ファイルです。

---

## 1. プロジェクト概要
- **アプリケーション名**: OpenTimetable
- **目的**: 学校・教育施設等の時間割（Timetable）を直感的に閲覧・管理・API提供するためのオープンソースフルスタックWebアプリケーション。
- **リポジトリ**: `https://github.com/sakurakun999/OpenTimetable`
- **デプロイ環境**: Cloudflare Workers (`wrangler`)
- **データベース**: Supabase (PostgreSQL, Row Level Security)
- **ライセンス**: GNU Affero General Public License v3.0 (AGPL-3.0)

---

## 2. 技術スタック (Tech Stack)
- **Frontend Framework**: React 19, Vite 6, TypeScript 5.7
- **Styling**: Tailwind CSS v3, clsx, tailwind-merge, lucide-react
- **Font**: Zen角ゴシック New（ドメイン共通キャッシュ eTLD+1 共有: `https://skrk999.com/fonts/zen-kaku-gothic-new.css`）
- **Routing**: React Router v7 (`react-router-dom`)
- **Edge Backend / API**: Cloudflare Workers (`@cloudflare/vite-plugin`, `wrangler`)
- **Database & Auth**: Supabase JS SDK (`@supabase/supabase-js`)
- **PWA**: `vite-plugin-pwa`, Workbox
- **品質原則**: サイト速度 (Performance), アクセシビリティ (Accessibility), UX (User Experience)

---

## 3. ディレクトリ構成 (Directory Structure)
- `public/`: 静的アセット (`favicon.svg`, `pwa-*.png`, `apple-touch-icon.png`, `robots.txt`, `sitemap.xml`, `llms.txt`, `widget/index.html`)
- `src/`:
  - `components/`:
    - `ViewScreen.tsx`: メイン閲覧画面（デイリー/ウィークリー、リアルタイムハイライト）
    - `AdminScreen.tsx`: 管理画面コンテナ
    - `ApiDocsScreen.tsx`: APIドキュメント & 対話型Playground
    - `ChangelogScreen.tsx`: 更新履歴画面
    - `NotFoundScreen.tsx`: 404画面
    - `OnboardingModal.tsx`: 初回設定・利用条件同意モーダル
    - `admin/`: 管理用コンポーネント (`AdminLoginForm`, `AdminTimetableEditor`, `CellEditModal`, `DayScheduleModal`, `schedule/`)
    - `docs/`: ドキュメント用コンポーネント (`ApiTester.tsx`)
    - `view/`: 閲覧用コンポーネント (`DailyTimetable`, `WeeklyTimetable`, `ActiveLessonPanel`, `TimetableHeader`, `TimetableSkeleton`)
    - `ui/`: 共通UI (`Dialog`, `ConfirmDialog`, `Toast`, `ErrorBoundary`, `PWAInstallPrompt`, `SmartLessonName`)
  - `data/`: `changelog.ts` (リリース履歴データ), `terms.ts` (ソフトウェア利用規約・免責事項)
  - `hooks/`: `useLessons.ts`, `useAuth.ts`, `useTimetableTime.ts`, `useDarkMode.ts`, `usePWAInstall.ts`, `useToast.ts`
  - `lib/`: `scheduleEngine.ts` (時程計算エンジン), `supabase.ts`, `dateUtils.ts`, `utils.ts`, `markdownGenerator.ts`
  - `types/`: `database.ts` (データ型定義・初期モック時間割)
  - `worker/`: Cloudflare Workers モジュール群 (`routes/`, `middleware/`, `services/`, `types.ts`)
  - `index.ts`: Workers エントリポイント・ルーティングディスパッチャ
  - `App.tsx`: 全体ルーティング定義
- `supabase/migrations/`: 初期データベーススキーマ (`20261108000000_init_schema.sql`)

---

## 4. 機能一覧 (Features)

### 4.1. 閲覧機能 (View Screen - `/`)
- **平日5日制・6日制対応**: 月〜金曜を基本とし、土日アクセス時は翌週月曜日を自動表示。
- **デイリー表示**: 選択曜日の時限別授業と時間帯を表示。同一連続授業の連結カード化。WAI-ARIA 1.2 Tabs に適合。
- **ウィークリー表示**: 月〜金の週間時間を一覧表示。横スクロール時に時限列を `sticky left-0` 固定。
- **リアルタイム進行ハイライト (`ActiveLessonPanel`)**: 進行中の授業と残り時間、進捗率バー（0〜100%）を表示。
- **スマート自然改行 (`SmartLessonName`)**: `<wbr />` と動的フォントスケーリング（下限12px）により、スマホでも全文をセル内に美しく収容。
- **PWA & オフライン対応**: Workbox によるオフラインキャッシュ。

### 4.2. 管理機能 (Admin Screen - `/admin`)
- **管理者認証**: Supabase Auth によるセキュアな認証。
- **時間割エディタ**: 各曜日の全時限（1〜7限）の授業名をインラインおよびモーダルで編集。
- **時程設定モーダル**: 規定時程（50分/45分/40分）およびカスタム時程を自由に変更可能。

### 4.3. 公開API & WebMCP機能 (`/api/schedule`, `/mcp`)
- **REST API (`GET /api/schedule`)**: トークンバケットレート制限（1分12回）、TTLキャッシュ（60秒）。
- **WebMCP エンドポイント (`POST /mcp`)**: Model Context Protocol ネイティブ対応。`tools/list`, `tools/call`（`get_schedule`）。
- **HTTP Content Negotiation (`Accept: text/markdown`)**: 全ページで AI エージェント向け構造化 Markdown を直接返却。

---

## 5. データモデル & セキュリティ (Data Model & Security)

### `lessons` テーブル (Supabase)
| カラム名 | 型 | 説明 |
| :--- | :--- | :--- |
| `id` | `uuid` | 主キー |
| `week_type` | `text` | 対象週 (`current` / `next`) |
| `day_of_week` | `text` | 曜日 (`mon`~`sun`) |
| `period` | `integer` | 時限 (1~10、0は時程メタデータ用) |
| `lesson_name` | `text` | 授業名 または 特別時程JSON |
| `updated_at` | `timestamp` | 更新日時 |
*ユニーク制約: `(week_type, day_of_week, period)`*

### `system_settings` テーブル
| カラム名 | 型 | 説明 |
| :--- | :--- | :--- |
| `key` | `text` | 設定キー (`admin_api_key_hash` 等) |
| `value` | `text` | 設定値 (SHA-256 暗号学的ハッシュ値等) |
| `description` | `text` | 説明文 |

### `sync_audit_logs` テーブル
同期アクセス監査ログテーブル。外部API経由での同期試行（成功・失敗・IP遮断）をすべて記録。

---

## 6. 変更履歴 (Change Log)

- **2026-11-08 (v1.0.0 OpenTimetable オープンソース初期リリース: Hydrogen)**:
  - リポジトリの初期公開。
  - セキュリティサニタイズ（本番APIキー・固有ドメイン・学校固有データの完全排除）。
  - クリーンな統合初期スキーマ `20261108000000_init_schema.sql` の配備。
  - PWA、REST API、WebMCP、Markdown for Agents 完備。
