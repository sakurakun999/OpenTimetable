# Changelog

All notable changes to OpenTimetable will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [2.0.0] - 2026-12-30

### Added
- 単一設定ファイル `src/config/site.ts` を新設（サイト名・開始時刻・時限数・祝日設定・教科カラー・初期時間割を集約）
- Supabase 未接続でもサンプル時間割で動作するゼロ設定デモモードを追加
- 公開画面向けエッジキャッシュ配信エンドポイント `GET /api/lessons` と `usePublicLessons` フックを追加（初期バンドルから Supabase SDK を分離）
- 管理画面にスマホ向け日別編集ビュー（`AdminDailyEditor`）、その他メニュー（`AdminOverflowMenu`）、ドラッグ複数選択（`useDragCellSelection`）、ボトムシート型モーダル（`Dialog`）、汎用 JSON エクスポート/インポートを追加
- 週末自動シフト、未昇格データ救済、週次自動ロールオーバー RPC（`auto_rollover_week()`）、祝日自動空きコマ化（`japaneseHolidays.ts`・設定で切替可）を追加
- GitHub Actions CI（`.github/workflows/ci.yml`）および Dependabot 設定（`.github/dependabot.yml`）を追加
- 新規導入向け統合スキーマ（`20261230000000_init_schema.sql`）と v1 からの移行マイグレーション（`20261230000001_migrate_v1_to_v2.sql`）を追加

### Changed
- Cloudflare Workers 基盤を Wrangler (`wrangler.jsonc`) から `cf` CLI (`cloudflare.config.ts`) へ移行
- ツールチェーンを最新メジャーへ全面更新（Vite 8、`@cloudflare/vite-plugin` v2、Tailwind CSS v4 + `@tailwindcss/vite`、TypeScript 6.0、ESLint 10、`lucide-react` v1、`workbox-build` v7.4）
- PWA Service Worker 生成を `vite-plugin-pwa` から Vite ビルドフック統合の `scripts/build-pwa.ts` へ移行し、ビルドハングを解消
- 外部フォント依存を廃止し、システムフォント標準（設定ファイルで任意 CSS URL を指定可能）へ変更
- ダークモード視認性、カウントダウン主役パネル、デイリー左右スワイプ、WCAG 2.1 AA アクセシビリティ、Worker セキュリティヘッダーおよび Soft-404 解消（HTTP 404 返却）を強化
- `is_admin()` の `search_path` 固定と `system_settings` の RLS ポリシーを厳格化

### Removed
- 外部同期 API キー機構（`ADMIN_API_KEY`、`x-api-key`、`sync_audit_logs`、`POST /api/schedule`）を撤廃
- 公開 API（`/api/schedule`）、WebMCP（`/mcp`）、API ドキュメント（`/docs`）、ウィジェット（`/widget`）、`Accept: text/markdown`、`/llms.txt`、`sitemap.xml` を削除し、セルフホスト向けの超軽量構成へスリム化
- 初回強制オンボーディングモーダル・文理コース選択・アプリ内更新履歴画面（`/changelog`）を削除
- 旧ビルド依存（`wrangler`, `vite-plugin-pwa`, `postcss`, `autoprefixer`, `tailwindcss-animate`）を削除

## [1.0.0] - 2026-11-08

### Added
- OpenTimetable オープンソース初期リリース
