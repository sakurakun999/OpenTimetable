import { Link } from 'react-router-dom';
import { ArrowLeft, Shield, Timer } from 'lucide-react';
import { ApiTester } from './docs/ApiTester';

export function ApiDocsScreen() {
  return (
    <div className="min-h-dvh bg-background text-foreground transition-colors duration-200">
      {/* Header */}
      <header className="border-b border-border bg-card/50 backdrop-blur sticky top-0 z-40 pt-safe">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link
              to="/"
              className="p-2 hover:bg-secondary rounded-lg transition-colors flex items-center justify-center text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              aria-label="時間割画面に戻る"
            >
              <ArrowLeft className="size-5" />
            </Link>
            <div>
              <h1 className="text-base font-bold text-foreground leading-tight">
                OpenTimetable API ドキュメント
              </h1>
              <p className="text-xs text-muted-foreground">開発者向け仕様書 & インタラクティブPlayground</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-mono bg-secondary px-2.5 py-1 rounded-full border border-border text-muted-foreground font-semibold">
              v1.0.0
            </span>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="max-w-7xl mx-auto px-4 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* Left Column: API Documentation */}
          <div className="lg:col-span-7 space-y-8">
            
            {/* Overview / Introduction */}
            <section className="space-y-3">
              <h2 className="text-xl font-bold tracking-tight">概要</h2>
              <p className="text-sm text-muted-foreground leading-relaxed">
                OpenTimetable REST API は、時間割マスターデータ（各時限の授業名や時程情報）をJSON形式で外部クライアント向けに提供するAPIです。
                Cloudflare Workers 上で動作し、高速なエッジレスポンスと高い耐障害性を誇ります。
              </p>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                <div className="p-3.5 rounded-xl border border-border bg-card/50 flex items-start gap-3">
                  <Timer className="size-5 text-primary shrink-0 mt-0.5" />
                  <div className="space-y-0.5">
                    <span className="text-sm font-semibold block">レートリミット</span>
                    <span className="text-xs text-muted-foreground">同一IPあたり 1分間に最大12回</span>
                  </div>
                </div>

                <div className="p-3.5 rounded-xl border border-border bg-card/50 flex items-start gap-3">
                  <Shield className="size-5 text-primary shrink-0 mt-0.5" />
                  <div className="space-y-0.5">
                    <span className="text-sm font-semibold block">認証不要 (Public)</span>
                    <span className="text-xs text-muted-foreground">APIキーなしで即座にGETリクエスト可能</span>
                  </div>
                </div>
              </div>
            </section>

            {/* WebMCP & Agent Markdown Section */}
            <section className="space-y-3">
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded text-xs font-black bg-blue-500/15 text-blue-800 dark:text-blue-300 border border-blue-500/25">
                  AI & WebMCP
                </span>
                <h2 className="text-lg font-semibold">AIエージェント / WebMCP連携</h2>
              </div>
              <p className="text-sm text-muted-foreground leading-relaxed">
                OpenTimetable は AI エージェントやクローラー向けに 2 種類の高度な連携インターフェースを標準搭載しています。
              </p>

              <div className="space-y-3 pt-1">
                <div className="p-4 rounded-xl border border-border bg-card/40 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-sm text-foreground flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-emerald-500" />
                      WebMCP (JSON-RPC 2.0 /tools/call)
                    </span>
                    <code className="text-xs font-mono bg-secondary px-2 py-0.5 rounded border border-border">POST /mcp</code>
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Model Context Protocol (MCP) に準拠したエンドポイントです。エージェントから <code className="font-mono">get_schedule</code> ツールを呼び出して任意の曜日・時限の時間割を構造化JSONで直接取得できます。
                  </p>
                </div>

                <div className="p-4 rounded-xl border border-border bg-card/40 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-sm text-foreground flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-purple-500" />
                      Markdown Content Negotiation
                    </span>
                    <code className="text-xs font-mono bg-secondary px-2 py-0.5 rounded border border-border">Accept: text/markdown</code>
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    全ページ（<code className="font-mono">/</code>, <code className="font-mono">/docs</code>, <code className="font-mono">/changelog</code>, <code className="font-mono">/api/schedule</code>）において、<code className="font-mono">Accept: text/markdown</code> ヘッダーを付与してリクエストすると、LLMフレンドリーな構造化Markdownを直接返却します。
                  </p>
                </div>
              </div>
            </section>

            {/* Base Endpoint */}
            <section className="space-y-3">
              <h2 className="text-lg font-semibold border-b border-border pb-1">ベース URL</h2>
              <div className="flex items-center justify-between gap-3 p-3 bg-secondary/30 rounded-lg border border-border font-mono text-sm overflow-x-auto">
                <span className="text-primary select-all">{window.location.origin}/api/schedule</span>
              </div>
            </section>

            {/* HTTP Methods & Parameters */}
            <section className="space-y-4">
              <h2 className="text-lg font-semibold border-b border-border pb-1">エンドポイント詳細</h2>
              
              <div className="space-y-2">
                <div className="flex items-center gap-2.5">
                  <span className="px-2 py-0.5 rounded text-xs font-semibold bg-primary text-primary-foreground font-mono">
                    GET
                  </span>
                  <span className="font-mono text-sm font-semibold">/api/schedule</span>
                </div>
                <p className="text-sm text-muted-foreground">
                  時間割情報を取得します。パラメータを指定しない場合は全曜日のスケジュールを返却します。
                </p>
              </div>

              {/* Query Parameters Table */}
              <div className="space-y-2">
                <h3 className="text-sm font-semibold text-muted-foreground">クエリパラメータ</h3>
                <div className="border border-border rounded-lg overflow-hidden bg-card/30">
                  <table className="w-full text-left text-sm border-collapse">
                    <thead>
                      <tr className="bg-secondary/40 border-b border-border text-xs text-muted-foreground">
                        <th className="p-3 font-semibold">パラメータ</th>
                        <th className="p-3 font-semibold">型</th>
                        <th className="p-3 font-semibold">必須</th>
                        <th className="p-3 font-semibold">説明</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border font-sans">
                      <tr>
                        <td className="p-3 font-mono font-medium text-xs text-primary">day</td>
                        <td className="p-3 text-xs text-muted-foreground font-mono">string</td>
                        <td className="p-3 text-xs text-muted-foreground">任意</td>
                        <td className="p-3 text-xs">
                          取得する曜日を指定。値: <code className="font-mono bg-secondary px-1 py-0.5 rounded text-xs">mon</code>, <code className="font-mono bg-secondary px-1 py-0.5 rounded text-xs">tue</code>, <code className="font-mono bg-secondary px-1 py-0.5 rounded text-xs">wed</code>, <code className="font-mono bg-secondary px-1 py-0.5 rounded text-xs">thu</code>, <code className="font-mono bg-secondary px-1 py-0.5 rounded text-xs">fri</code>, <code className="font-mono bg-secondary px-1 py-0.5 rounded text-xs">sat</code>, <code className="font-mono bg-secondary px-1 py-0.5 rounded text-xs">all</code> (デフォルトは <code className="font-mono">all</code>)
                        </td>
                      </tr>
                      <tr>
                        <td className="p-3 font-mono font-medium text-xs text-primary">period</td>
                        <td className="p-3 text-xs text-muted-foreground font-mono">number</td>
                        <td className="p-3 text-xs text-muted-foreground">任意</td>
                        <td className="p-3 text-xs">
                          特定の時限のみを取得する場合に指定。値: <code className="font-mono bg-secondary px-1 py-0.5 rounded text-xs">1</code> 〜 <code className="font-mono bg-secondary px-1 py-0.5 rounded text-xs">7</code> の整数
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </section>

            {/* Error handling */}
            <section className="space-y-3">
              <h2 className="text-lg font-semibold border-b border-border pb-1">エラーハンドリング</h2>
              <p className="text-sm text-muted-foreground leading-relaxed">
                リクエスト処理中にエラーが発生した場合、適切なHTTPステータスコードとともに構造化されたエラーJSONを返します。
              </p>
              <div className="border border-border rounded-lg overflow-hidden bg-card/30">
                <table className="w-full text-left text-sm border-collapse">
                  <thead>
                    <tr className="bg-secondary/40 border-b border-border text-xs text-muted-foreground">
                      <th className="p-3 font-semibold">ステータスコード</th>
                      <th className="p-3 font-semibold">エラーコード (JSON)</th>
                      <th className="p-3 font-semibold">発生理由</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border text-xs">
                    <tr>
                      <td className="p-3 font-mono">400 Bad Request</td>
                      <td className="p-3 font-mono text-destructive">BAD_REQUEST</td>
                      <td className="p-3 text-muted-foreground">無効な曜日や時限パラメータが送信された場合</td>
                    </tr>
                    <tr>
                      <td className="p-3 font-mono">429 Too Many Requests</td>
                      <td className="p-3 font-mono text-destructive">TOO_MANY_REQUESTS</td>
                      <td className="p-3 text-muted-foreground">同一の接続元(IP)から1分間に12回を超える接続があった場合</td>
                    </tr>
                    <tr>
                      <td className="p-3 font-mono">500 Internal Server Error</td>
                      <td className="p-3 font-mono text-destructive">INTERNAL_SERVER_ERROR</td>
                      <td className="p-3 text-muted-foreground">Supabaseなどのデータベース通信で予期しないエラーが発生した場合</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </section>

            {/* Response structure */}
            <section className="space-y-4">
              <h2 className="text-lg font-semibold border-b border-border pb-1">レスポンスの構造 (JSON)</h2>
              <p className="text-sm text-muted-foreground leading-relaxed">
                APIリクエストが成功した場合、以下の構造を持つJSONデータが返却されます。パラメータによって返されるデータ構造が異なります。
              </p>

              {/* Day Parameter !== 'all' */}
              <div className="space-y-2">
                <h3 className="text-sm font-semibold text-foreground">1. 曜日指定時 (day &ne; "all" の場合)</h3>
                <div className="border border-border rounded-lg overflow-hidden bg-card/30">
                  <table className="w-full text-left text-sm border-collapse">
                    <thead>
                      <tr className="bg-secondary/40 border-b border-border text-xs text-muted-foreground">
                        <th className="p-3 font-semibold">キー名</th>
                        <th className="p-3 font-semibold">型</th>
                        <th className="p-3 font-semibold">説明</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border text-xs">
                      <tr>
                        <td className="p-3 font-mono text-primary font-medium">status</td>
                        <td className="p-3 font-mono text-muted-foreground">string</td>
                        <td className="p-3 text-muted-foreground">処理結果。常に <code className="font-mono bg-secondary px-1 py-0.5 rounded text-xs">"success"</code> となります。</td>
                      </tr>
                      <tr>
                        <td className="p-3 font-mono text-primary font-medium">data</td>
                        <td className="p-3 font-mono text-muted-foreground">object</td>
                        <td className="p-3 text-muted-foreground">時間割データオブジェクト。</td>
                      </tr>
                      <tr>
                        <td className="p-3 font-mono text-primary font-medium pl-6">data.day</td>
                        <td className="p-3 font-mono text-muted-foreground">string</td>
                        <td className="p-3 text-muted-foreground">指定された曜日 (<code className="font-mono bg-secondary px-1 py-0.5 rounded text-xs">"mon"</code> 〜 <code className="font-mono bg-secondary px-1 py-0.5 rounded text-xs">"sat"</code>)。</td>
                      </tr>
                      <tr>
                        <td className="p-3 font-mono text-primary font-medium pl-6">data.duration</td>
                        <td className="p-3 font-mono text-muted-foreground">number</td>
                        <td className="p-3 text-muted-foreground">1コマの授業の長さ（分）。通常は <code className="font-mono bg-secondary px-1 py-0.5 rounded text-xs">40</code>, <code className="font-mono bg-secondary px-1 py-0.5 rounded text-xs">45</code>, <code className="font-mono bg-secondary px-1 py-0.5 rounded text-xs">50</code>、特別時程時は設定値または代表値。</td>
                      </tr>
                      <tr>
                        <td className="p-3 font-mono text-primary font-medium pl-6">data.schedule_type</td>
                        <td className="p-3 font-mono text-muted-foreground">string</td>
                        <td className="p-3 text-muted-foreground">時程の種別 (<code className="font-mono bg-secondary px-1 py-0.5 rounded text-xs">"standard"</code>, <code className="font-mono bg-secondary px-1 py-0.5 rounded text-xs">"shortened_45"</code>, <code className="font-mono bg-secondary px-1 py-0.5 rounded text-xs">"shortened_40"</code>, <code className="font-mono bg-secondary px-1 py-0.5 rounded text-xs">"special"</code>)。</td>
                      </tr>
                      <tr>
                        <td className="p-3 font-mono text-primary font-medium pl-6">data.schedule_label</td>
                        <td className="p-3 font-mono text-muted-foreground">string</td>
                        <td className="p-3 text-muted-foreground">UI表示用ラベル (<code className="font-mono bg-secondary px-1 py-0.5 rounded text-xs">"通常"</code>, <code className="font-mono bg-secondary px-1 py-0.5 rounded text-xs">"45分"</code>, <code className="font-mono bg-secondary px-1 py-0.5 rounded text-xs">"40分"</code>, <code className="font-mono bg-secondary px-1 py-0.5 rounded text-xs">"特別"</code>)。</td>
                      </tr>
                      <tr>
                        <td className="p-3 font-mono text-primary font-medium pl-6">data.periods</td>
                        <td className="p-3 font-mono text-muted-foreground">array</td>
                        <td className="p-3 text-muted-foreground">時限ごとのスケジュール情報の配列。</td>
                      </tr>
                      <tr>
                        <td className="p-3 font-mono text-primary font-medium pl-10">data.periods[].period</td>
                        <td className="p-3 font-mono text-muted-foreground">number</td>
                        <td className="p-3 text-muted-foreground">時限 (1 〜 7)。</td>
                      </tr>
                      <tr>
                        <td className="p-3 font-mono text-primary font-medium pl-10">data.periods[].start</td>
                        <td className="p-3 font-mono text-muted-foreground">string</td>
                        <td className="p-3 text-muted-foreground">授業開始時刻 (例: <code className="font-mono bg-secondary px-1 py-0.5 rounded text-xs">"08:40"</code>)。</td>
                      </tr>
                      <tr>
                        <td className="p-3 font-mono text-primary font-medium pl-10">data.periods[].end</td>
                        <td className="p-3 font-mono text-muted-foreground">string</td>
                        <td className="p-3 text-muted-foreground">授業終了時刻 (例: <code className="font-mono bg-secondary px-1 py-0.5 rounded text-xs">"09:30"</code>)。</td>
                      </tr>
                      <tr>
                        <td className="p-3 font-mono text-primary font-medium pl-10">data.periods[].lesson_name</td>
                        <td className="p-3 font-mono text-muted-foreground">string</td>
                        <td className="p-3 text-muted-foreground">授業名。未登録の場合は空文字。選択科目の場合は改行区切りで複数表記されます。</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Day Parameter === 'all' */}
              <div className="space-y-2">
                <h3 className="text-sm font-semibold text-foreground">2. 全曜日取得時 (day = "all" の場合)</h3>
                <div className="border border-border rounded-lg overflow-hidden bg-card/30">
                  <table className="w-full text-left text-sm border-collapse">
                    <thead>
                      <tr className="bg-secondary/40 border-b border-border text-xs text-muted-foreground">
                        <th className="p-3 font-semibold">キー名</th>
                        <th className="p-3 font-semibold">型</th>
                        <th className="p-3 font-semibold">説明</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border text-xs">
                      <tr>
                        <td className="p-3 font-mono text-primary font-medium">status</td>
                        <td className="p-3 font-mono text-muted-foreground">string</td>
                        <td className="p-3 text-muted-foreground">処理結果。常に <code className="font-mono bg-secondary px-1 py-0.5 rounded text-xs">"success"</code> となります。</td>
                      </tr>
                      <tr>
                        <td className="p-3 font-mono text-primary font-medium">data</td>
                        <td className="p-3 font-mono text-muted-foreground">object</td>
                        <td className="p-3 text-muted-foreground">時間割データオブジェクト。</td>
                      </tr>
                      <tr>
                        <td className="p-3 font-mono text-primary font-medium pl-6">data.schedule</td>
                        <td className="p-3 font-mono text-muted-foreground">array</td>
                        <td className="p-3 text-muted-foreground">各曜日の時間割情報の配列（月〜土の6要素）。</td>
                      </tr>
                      <tr>
                        <td className="p-3 font-mono text-primary font-medium pl-10">data.schedule[].day</td>
                        <td className="p-3 font-mono text-muted-foreground">string</td>
                        <td className="p-3 text-muted-foreground">該当する曜日 (<code className="font-mono bg-secondary px-1 py-0.5 rounded text-xs">"mon"</code> 〜 <code className="font-mono bg-secondary px-1 py-0.5 rounded text-xs">"sat"</code>)。</td>
                      </tr>
                      <tr>
                        <td className="p-3 font-mono text-primary font-medium pl-10">data.schedule[].duration</td>
                        <td className="p-3 font-mono text-muted-foreground">number</td>
                        <td className="p-3 text-muted-foreground">1コマの授業の長さ（分）。</td>
                      </tr>
                      <tr>
                        <td className="p-3 font-mono text-primary font-medium pl-10">data.schedule[].periods</td>
                        <td className="p-3 font-mono text-muted-foreground">array</td>
                        <td className="p-3 text-muted-foreground">時限ごとのスケジュール情報の配列（構造は上記と同様）。</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </section>
          </div>

          {/* Right Column: Try It Out & Playground */}
          <div className="lg:col-span-5 space-y-6">
            <ApiTester />
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="mt-12 border-t border-border/40 bg-card/30 text-xs text-muted-foreground py-6 px-4 pb-safe">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-4">
            <Link
              to="/"
              className="hover:text-foreground transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary rounded"
            >
              時間割
            </Link>
            <Link
              to="/docs"
              className="text-foreground font-semibold hover:underline transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary rounded"
            >
              APIドキュメント
            </Link>
            <Link
              to="/changelog"
              className="hover:text-foreground transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary rounded"
            >
              更新履歴
            </Link>
          </div>
          <div className="text-xs text-muted-foreground/80 select-none">
            &copy; 2026{' '}
            <a
              href="https://skrk999.com"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:underline hover:text-foreground font-bold transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary rounded"
            >
              sakurakun999 &middot; skrk999.com
            </a>{' '}
            / OpenTimetable. (オープンソース)
          </div>
        </div>
      </footer>
    </div>
  );
}

