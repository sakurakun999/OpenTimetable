import { getScheduleInfoForDay, DAYS_OF_WEEK_JP, DAYS_SHORT_JP } from '../types/database';
import type { Lesson, DayOfWeek } from '../types/database';
import { CHANGELOG_DATA } from '../data/changelog';

/**
 * テキストから概算トークン数を算出
 * CJK（日本語等）は文字単位、ASCII・記号・空白はワード/文字比率で重み付け
 */
export function estimateTokens(text: string): number {
  let tokens = 0;
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    if (code > 0x2e80) {
      // CJK等のマルチバイト文字（約1〜1.2トークン/文字）
      tokens += 1;
    } else if (code === 0x20 || code === 0x0a || code === 0x09) {
      // 空白・改行（約0.25トークン）
      tokens += 0.25;
    } else {
      // ASCII英数字・記号（約0.3トークン）
      tokens += 0.3;
    }
  }
  return Math.max(1, Math.ceil(tokens));
}

/**
 * Markdown テーブルセル用のエスケープ関数
 * パイプ文字 (|) や HTML タグ、改行による表破壊・インジェクションを防止
 */
function escapeMarkdownTableCell(text: string): string {
  if (!text) return '-';
  return text
    .replace(/\|/g, '\\|')
    .replace(/\r?\n/g, ' / ')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

/**
 * 日本標準時 (JST: UTC+9) の日時情報を取得
 */
function getJstDate() {
  const now = new Date();
  const jst = new Date(now.getTime() + (9 * 60 + now.getTimezoneOffset()) * 60000);
  const year = jst.getFullYear();
  const month = jst.getMonth() + 1;
  const date = jst.getDate();
  const dayIndex = jst.getDay(); // 0: 日, 1: 月, 2: 火, 3: 水, 4: 木, 5: 金, 6: 土
  const dayMap: DayOfWeek[] = ['mon', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
  const dayKey = dayMap[dayIndex];
  const isSunday = dayIndex === 0;
  const dayJp = isSunday ? '日曜日（翌月曜を表示）' : DAYS_OF_WEEK_JP[dayKey];
  const hours = String(jst.getHours()).padStart(2, '0');
  const minutes = String(jst.getMinutes()).padStart(2, '0');
  return {
    year,
    month,
    date,
    dayIndex,
    dayKey,
    dayJp,
    timeStr: `${hours}:${minutes}`,
    isoDate: `${year}-${String(month).padStart(2, '0')}-${String(date).padStart(2, '0')}`
  };
}

/**
 * メインページ (/) の Markdown 表現を生成
 */
export function generateHomeMarkdown(lessons: Lesson[], baseUrl: string): string {
  const jst = getJstDate();
  const todaySchedule = getScheduleInfoForDay(jst.dayKey, lessons);

  // 今日の授業テーブル
  const todayRows = todaySchedule.periods.map(p => {
    const lesson = lessons.find(l => l.day_of_week === jst.dayKey && l.period === p.num);
    const lessonName = escapeMarkdownTableCell(lesson?.lesson_name || '');
    return `| ${p.num}限 | ${p.start} - ${p.end} | ${lessonName} |`;
  }).join('\n');

  // 週間授業テーブル
  const days: DayOfWeek[] = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
  const header = `| 時限 | ${days.map(d => `${DAYS_SHORT_JP[d]} (${DAYS_OF_WEEK_JP[d]})`).join(' | ')} |`;
  const separator = `| :---: | ${days.map(() => ':---').join(' | ')} |`;

  const weekRows: string[] = [];
  for (let period = 1; period <= 7; period++) {
    const cells = days.map(d => {
      const lesson = lessons.find(l => l.day_of_week === d && l.period === period);
      return escapeMarkdownTableCell(lesson?.lesson_name || '');
    });
    weekRows.push(`| ${period}限 | ${cells.join(' | ')} |`);
  }

  return `# OpenTimetable - 授業時間割配信・管理システム

> 学校・教育施設向けのリアルタイム時間割・時程管理プラットフォーム。
> PWA対応、特別時程（45分/40分/カスタム）、REST API、WebMCP、および Markdown for Agents をサポートしています。

---

## 本日の情報 (${jst.isoDate} ${jst.dayJp} ${jst.timeStr} JST)

- **適用時程**: ${todaySchedule.fullLabel} (${todaySchedule.duration}分授業)
- **対象曜日**: ${DAYS_OF_WEEK_JP[jst.dayKey]}

### 今日のタイムライン
| 時限 | 時間帯 | 授業名 |
| :---: | :---: | :--- |
${todayRows}

---

## 週間時間割一覧
${header}
${separator}
${weekRows.join('\n')}

---

## AIエージェント・開発者向け機能 (Agent & API Endpoints)

OpenTimetable は LLM や AI エージェントとの連携を第一級機能として設計されています。

1. **Markdown for Agents (Content Negotiation)**
   - 全ページで \`Accept: text/markdown\` ヘッダーをサポート。本ヘッダーを送信することで、HTMLレイアウトを除去した純粋な Markdown 表現を即座に取得できます。
   - レスポンスには推定トークン数ヘッダー (\`x-markdown-tokens\`) が付与されます。
   - サイト索引: [llms.txt](${baseUrl}/llms.txt)

2. **REST API (\`/api/schedule\`)**
   - \`GET ${baseUrl}/api/schedule?day=all\` : 全曜日または特定曜日の時間割・時程を JSON で取得。
   - \`Accept: text/markdown\` を付与すると、Markdown 表形式で直接取得可能。
   - 仕様詳細は [API仕様書](${baseUrl}/docs) をご覧ください。

3. **WebMCP Server (\`/mcp\`)**
   - \`POST ${baseUrl}/mcp\` : Model Context Protocol (JSON-RPC 2.0) によるエージェントツール連携。
   - ツール: \`get_schedule\`（時間割の照会）を提供。

---

## 関連ページ・ナビゲーション
- [API仕様書 & WebMCP ドキュメント](${baseUrl}/docs)
- [更新履歴 (Changelog)](${baseUrl}/changelog)
- [管理画面](${baseUrl}/admin)
- [llms.txt](${baseUrl}/llms.txt)

---
© 2026 sakurakun999 · [skrk999.com](https://skrk999.com)
`;
}

/**
 * API 仕様書 (/docs) の Markdown 表現
 */
export function generateDocsMarkdown(baseUrl: string): string {
  return `# OpenTimetable - API & WebMCP ドキュメント

OpenTimetable では、外部アプリケーションおよび AI エージェントから時間割データを取得・操作するための複数のインターフェースを提供しています。

---

## 1. 認証と利用規約 (Authentication & Rate Limits)
- **認証**: パブリックエンドポイントのため、APIキー不要で即座にアクセス可能です。
- **レート制限**: 1IPアドレスあたり **1分間に12回**（トークンバケット方式）。
- **CORS**: \`Access-Control-Allow-Origin: *\` でクロスオリジンリクエストに対応。

---

## 2. REST API (\`/api/schedule\`)

### エンドポイント
\`GET ${baseUrl}/api/schedule\`

### クエリパラメータ
| パラメータ | 型 | 必須 | デフォルト | 説明 |
| :--- | :--- | :---: | :---: | :--- |
| \`day\` | string | 任意 | \`all\` | \`all\`, \`mon\`, \`tue\`, \`wed\`, \`thu\`, \`fri\`, \`sat\` のいずれか |
| \`period\` | number | 任意 | (なし) | \`1\` 〜 \`7\` の時限番号。指定時は該当時限のみを抽出 |

### レスポンス形式
- デフォルト: JSON (\`Content-Type: application/json; charset=utf-8\`)
- Markdown: リクエストに \`Accept: text/markdown\` を指定した場合、Markdown 表形式で返却。

#### curl 例 (JSON)
\`\`\`bash
curl -s "${baseUrl}/api/schedule?day=mon"
\`\`\`

#### curl 例 (Markdown)
\`\`\`bash
curl -s -H "Accept: text/markdown" "${baseUrl}/api/schedule?day=mon"
\`\`\`

---

## 3. WebMCP Server (\`/mcp\`)

Model Context Protocol (JSON-RPC 2.0) をエッジでネイティブサポートしています。Claude Desktop や各種 LLM エージェントからツールとして呼び出すことができます。

### エンドポイント
\`POST ${baseUrl}/mcp\`

### 提供ツール: \`get_schedule\`
- **説明**: OpenTimetable から指定曜日・時限の授業時間割と時程情報を取得します。
- **引数**:
  - \`day\` (string, 任意): \`all\`, \`mon\`, \`tue\`, \`wed\`, \`thu\`, \`fri\`, \`sat\`
  - \`period\` (number, 任意): 1 〜 7

#### MCP リクエスト例 (\`tools/call\`)
\`\`\`json
{
  "jsonrpc": "2.0",
  "method": "tools/call",
  "params": {
    "name": "get_schedule",
    "arguments": {
      "day": "mon"
    }
  },
  "id": 1
}
\`\`\`

---

## 4. Markdown for Agents (Content Negotiation)

OpenTimetable のすべての HTML ページ（トップページ、ドキュメント、更新履歴等）は、HTTP コンテンツネゴシエーションに対応しています。

\`\`\`bash
curl -s -H "Accept: text/markdown" "${baseUrl}/"
\`\`\`

- **レスポンスヘッダー**:
  - \`Content-Type: text/markdown; charset=utf-8\`
  - \`Vary: Accept\`
  - \`x-markdown-tokens: <token_count>\` (概算トークン数)

---
© 2026 sakurakun999 · [skrk999.com](https://skrk999.com)
`;
}

/**
 * 更新履歴 (/changelog) の Markdown 表現
 */
export function generateChangelogMarkdown(baseUrl: string): string {
  const releases = CHANGELOG_DATA.map(rel => {
    const changes = rel.changes.map(ch => {
      let line = `- **[${ch.category.toUpperCase()}]** ${ch.text}`;
      if (ch.details && ch.details.length > 0) {
        line += '\n' + ch.details.map(d => `  - ${d}`).join('\n');
      }
      return line;
    }).join('\n');

    return `### ${rel.version} (${rel.editionName} / ${rel.codenameJp || ''}) - ${rel.date}
**${rel.title}**

${rel.summary}

${changes}
`;
  }).join('\n---\n\n');

  return `# OpenTimetable - 更新履歴 (Changelog)

OpenTimetable の全バージョンの変更履歴とリリースノートです。

---

${releases}

---

## 関連リンク
- [OpenTimetable トップページ](${baseUrl}/)
- [API仕様書 & WebMCP ドキュメント](${baseUrl}/docs)
- [llms.txt](${baseUrl}/llms.txt)

---
© 2026 sakurakun999 · [skrk999.com](https://skrk999.com)
`;
}

/**
 * 管理画面 (/admin) の Markdown 表現
 */
export function generateAdminMarkdown(baseUrl: string): string {
  return `# OpenTimetable - 管理画面 (Admin)

> 管理者専用コンソールです。時間割データの編集、特別時程の設定、一括更新を行えます。

---

## 機能一覧
1. **時間割編集**: 月曜〜土曜、1限〜7限の授業名・担当者等の変更。
2. **時程管理**: 規定時程（50分/45分/40分）の切替、カスタム開始時刻・休憩時間の設定。
3. **データ同期**: Supabase への即時反映と Cloudflare エッジキャッシュの自動更新。

※ 管理機能の利用にはログイン（認証）が必要です。Webブラウザから [${baseUrl}/admin](${baseUrl}/admin) にアクセスして操作してください。

---
© 2026 sakurakun999 · [skrk999.com](https://skrk999.com)
`;
}

/**
 * /api/schedule で Markdown が要求された場合の表現
 */
export function generateScheduleMarkdown(scheduleData: any): string {
  if (Array.isArray(scheduleData.schedule)) {
    // 全曜日の場合
    const sections = scheduleData.schedule.map((item: any) => {
      const dayJp = DAYS_OF_WEEK_JP[item.day as DayOfWeek] || item.day;
      const rows = item.periods.map((p: any) => 
        `| ${p.period}限 | ${p.start} - ${p.end} | ${escapeMarkdownTableCell(p.lesson_name || '')} |`
      ).join('\n');

      return `### ${dayJp} (${item.schedule_label || '通常時程'} / ${item.duration}分)
| 時限 | 時間 | 授業名 |
| :---: | :---: | :--- |
${rows}
`;
    }).join('\n');

    return `# OpenTimetable - 週間時間割データ

${sections}
`;
  } else {
    // 単一曜日の場合
    const dayJp = DAYS_OF_WEEK_JP[scheduleData.day as DayOfWeek] || scheduleData.day;
    const rows = scheduleData.periods.map((p: any) => 
      `| ${p.period}限 | ${p.start} - ${p.end} | ${escapeMarkdownTableCell(p.lesson_name || '')} |`
    ).join('\n');

    return `# OpenTimetable - ${dayJp}の時間割

- **時程**: ${scheduleData.schedule_label || '通常'} (${scheduleData.duration}分)

| 時限 | 時間 | 授業名 |
| :---: | :---: | :--- |
${rows}
`;
  }
}

/**
 * 404 Not Found の Markdown 表現
 */
export function generateNotFoundMarkdown(pathname: string, baseUrl: string): string {
  return `# 404 Not Found

指定されたリソース \`${pathname}\` は存在しません。

- [OpenTimetable トップページ](${baseUrl}/)
- [API仕様書](${baseUrl}/docs)
- [更新履歴](${baseUrl}/changelog)

---
© 2026 sakurakun999 · [skrk999.com](https://skrk999.com)
`;
}

/**
 * llms.txt の Markdown 表現
 */
export function generateLlmsTxt(baseUrl: string): string {
  return `# OpenTimetable

> リアルタイム授業時間割配信・管理システム。PWA対応、特別時程、REST API、WebMCPを完備。

## Overview
OpenTimetable delivers school and facility timetable schedules in real time. It is fully accessible to AI agents via HTTP content negotiation (Accept: text/markdown), REST API, and WebMCP (Model Context Protocol).

## Documentation
- [API Documentation](${baseUrl}/docs): REST API and WebMCP specification
- [Changelog](${baseUrl}/changelog): Version history and release notes
- [Admin Console](${baseUrl}/admin): Administrative controls and timetable editor

## Endpoints
- [Schedule API](${baseUrl}/api/schedule): GET timetable data in JSON or Markdown format
- [WebMCP Server](${baseUrl}/mcp): POST JSON-RPC 2.0 endpoint for AI agent tools

## Features
- Real-time lesson progress highlights
- Daily and weekly timetable views
- Flexible duration support (50m, 45m, 40m, custom)
- Token-bucket rate limiting (12 req/min)
- WCAG AA compliant accessible interface

---
© 2026 sakurakun999 · https://skrk999.com
`;
}
