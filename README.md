# OpenTimetable

> 学校・教育施設向けのリアルタイム授業時間割配信・管理システム (Open Source Realtime Timetable System)

OpenTimetable は、学校や教育機関、施設における授業時間割の閲覧・編集・API配信をワンストップで行えるオープンソースのフルスタックWebアプリケーションです。

レスポンシブな Web UI に加え、Progressive Web App (PWA) によるオフライン閲覧、外部連携用 REST API、AIエージェントと直接通信できる Model Context Protocol (WebMCP)、iOS WidgetWeb 向けウィジェットを標準搭載しています。

---

## 主な特徴 (Features)

- **直感的な時間割ビュー**:
  - **デイリー表示**: 当日（または選択曜日）の時限別レッスンと時間帯を表示。同一の連続授業は自動で連結カード化。
  - **ウィークリー表示**: 平日5日制（または土曜含む6日制）の週間時間割を一覧表示。横スクロール時も時限列を固定。
  - **今週・翌週切り替え**: 2週間分の時間割データを保持し、ワンタップでスムーズに切り替え可能。
- **リアルタイム進行ハイライト**:
  - 現在時刻と時程設定を比較し、進行中の授業・残り時間バッジおよびプログレスバーをリアルタイム表示。
- **時程（日課）の柔軟なカスタマイズ**:
  - 通常50分時程、短縮45分・40分時程のワンタップ切り替えに対応。
  - 時限別の手動カスタム開始・終了時刻設定に対応。
- **堅牢な管理者コンソール**:
  - Supabase Auth によるセキュアな管理者ログイン。
  - 直感的なセル編集・一括変更・削除機能。
- **開発者 & AIエージェント親和性**:
  - **REST API (`/api/schedule`)**: 時間割マスターデータを JSON または Markdown で取得可能。トークンバケットによるレート制限（1分12回）完備。
  - **WebMCP Server (`/mcp`)**: Model Context Protocol (JSON-RPC 2.0) ネイティブ対応。Claude 等の AI エージェントから時間割ツールとして呼び出し可能。
  - **Markdown for Agents**: HTTP コンテンツネゴシエーション (`Accept: text/markdown`) により、全ページを AI フレンドリーな Markdown で直接取得可能。
- **高速エッジ配信 & オフライン対応 (PWA)**:
  - Cloudflare Workers による超低遅延エッジルーティング。
  - Workbox による Service Worker キャッシュにより、通信圏外でも直前に読み込んだ時間割を表示。
- **アクセシビリティ (WCAG AA 準拠)**:
  - WAI-ARIA 1.2 Tabs 仕様に適合したタブUI、キーボードナビゲーション、適切なコントラスト比、フォントサイズ下限（12px以上）の徹底。

---

## 技術スタック (Tech Stack)

| レイヤー | 技術 |
| :--- | :--- |
| **Frontend** | React 19, TypeScript, Vite 6, Tailwind CSS v3 |
| **Routing** | React Router v7 |
| **Icons** | Lucide React |
| **Font** | Zen角ゴシック New（ドメイン共通キャッシュ配信） |
| **Edge Backend / API** | Cloudflare Workers (`@cloudflare/vite-plugin`, `wrangler`) |
| **Database & Auth** | Supabase (PostgreSQL, Row Level Security) |
| **PWA** | `vite-plugin-pwa`, Workbox |

---

## クイックスタート (Getting Started)

### 1. 前提条件
- Node.js 24 以上
- npm
- Supabase アカウント（無料プランで利用可能）
- Cloudflare アカウント（デプロイ時）

### 2. リポジトリのクローンと依存パッケージ導入
```bash
git clone https://github.com/sakurakun999/OpenTimetable.git
cd OpenTimetable
npm install
```

### 3. 環境変数の設定

#### クライアント用 (.env.local)
`.env.example` をコピーして `.env.local` を作成します。
```bash
cp .env.example .env.local
```
```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
```

#### Cloudflare Workers ローカル開発用 (.dev.vars)
`.dev.vars.example` をコピーして `.dev.vars` を作成します。
```bash
cp .dev.vars.example .dev.vars
```
```env
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_ANON_KEY=your-supabase-anon-key
ADMIN_API_KEY=your-custom-admin-api-key
```

### 4. データベースの初期化 (Supabase)
Supabase ダッシュボードの **SQL Editor** を開き、[`supabase/migrations/20261108000000_init_schema.sql`](supabase/migrations/20261108000000_init_schema.sql) の内容を実行してください。

これにより以下のテーブルとセキュリティポリシーが作成されます：
- `lessons`: 時間割・時程データ
- `system_settings`: システム構成・APIキーハッシュ
- `sync_audit_logs`: 同期アクセス監査ログ
- 各種 Row Level Security (RLS) ポリシー

### 5. ローカル開発サーバーの起動
```bash
npm run dev
```
ブラウザで `http://localhost:5173` を開きます。

---

## ビルド & デプロイ (Build & Deploy)

### プロダクションビルド
```bash
npm run build
```

### Cloudflare Workers へのデプロイ
1. Cloudflare Dashboard の **Workers & Pages > Settings > Variables and Secrets** にて以下の環境変数を登録します：
   - `SUPABASE_URL`
   - `SUPABASE_ANON_KEY`
   - `ADMIN_API_KEY` (Secret)
2. デプロイコマンドを実行します：
```bash
npm run deploy
```

---

## API仕様 (API Reference)

### 時間割取得 API (`GET /api/schedule`)
```bash
# 全曜日の時間割 (JSON)
curl -s "https://your-domain.com/api/schedule?day=all"

# 月曜日の時間割 (Markdown 表形式)
curl -s -H "Accept: text/markdown" "https://your-domain.com/api/schedule?day=mon"
```

### WebMCP (`POST /mcp`)
Model Context Protocol に対応したクライアントから `get_schedule` ツールを呼び出すことができます。

詳細な仕様と対話的 Playground はアプリ内の `/docs` 画面をご覧ください。

---

## ライセンス (License)

本プロジェクトは **GNU Affero General Public License v3.0 (AGPL-3.0)** のもとで公開されています。
詳細は [LICENSE](LICENSE) ファイルをご確認ください。

---

## クレジット (Credits)

Developed by [sakurakun999](https://skrk999.com)
