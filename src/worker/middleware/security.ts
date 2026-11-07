import { estimateTokens } from '../../lib/markdownGenerator';

// 共通のセキュリティポリシー (CSP) - 汎用SupabaseおよびフォントCDNを許可
export const contentSecurityPolicy = "default-src 'self'; script-src 'self' 'unsafe-inline' https://*.supabase.co; style-src 'self' 'unsafe-inline' https://skrk999.com; font-src 'self' https://skrk999.com data:; img-src 'self' data: https:; connect-src 'self' https://*.supabase.co wss://*.supabase.co https://skrk999.com; frame-ancestors 'none';";

// ウィジェット用セキュリティポリシー (WidgetWeb等の外部アプリやiframeからの埋め込みを許可)
export const widgetContentSecurityPolicy = "default-src 'self'; script-src 'self' 'unsafe-inline' https://*.supabase.co; style-src 'self' 'unsafe-inline' https://skrk999.com; font-src 'self' https://skrk999.com data:; img-src 'self' data: https:; connect-src 'self' https://*.supabase.co wss://*.supabase.co https://skrk999.com; frame-ancestors *;";

// 共通のCORS & セキュリティヘッダー (x-timestamp を追加)
export const corsHeaders: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, x-api-key, x-timestamp',
  'Content-Type': 'application/json; charset=utf-8',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
  'Content-Security-Policy': contentSecurityPolicy
};

// 成功レスポンス用のキャッシュコントロール付きヘッダー (/api/schedule用)
export const apiResponseHeaders: Record<string, string> = {
  ...corsHeaders,
  'Cache-Control': 'public, max-age=300, s-maxage=1800',
};

// OPTIONS プリフライト用ヘッダー
export const optionsHeaders: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, x-api-key, x-timestamp',
  'Access-Control-Max-Age': '86400',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains'
};

// クライアントが Markdown を要求しているか判定 (Accept: text/markdown)
export function isMarkdownRequested(request: Request): boolean {
  const accept = request.headers.get('Accept') || '';
  return accept.includes('text/markdown');
}

// リクエストからオリジンの Base URL を取得
export function getBaseUrl(request: Request): string {
  const url = new URL(request.url);
  return `${url.protocol}//${url.host}`;
}

// Markdown レスポンス作成ヘルパー (Markdown for Agents 規格適合)
export function createMarkdownResponse(
  markdown: string,
  status: number = 200,
  extraHeaders: Record<string, string> = {}
): Response {
  const tokens = estimateTokens(markdown);
  return new Response(markdown, {
    status,
    headers: {
      ...corsHeaders,
      'Content-Type': 'text/markdown; charset=utf-8',
      'Vary': 'Accept',
      'x-markdown-tokens': String(tokens),
      'Cache-Control': 'public, max-age=60, s-maxage=300',
      ...extraHeaders
    }
  });
}

// ----------------------------------------------------
// 暗号学的セキュリティ関数群 (Web Crypto API)
// ----------------------------------------------------

// 文字列の SHA-256 ハッシュ（16進文字列）を計算
export async function sha256Hex(input: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(input);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

// 暗号学的一定時間比較 (Constant-Time Comparison / タイミング攻撃の完全遮断)
// 早期リターンを排除し、ビットXOR累算により一定時間で比較
export function constantTimeEqual(a: string, b: string): boolean {
  if (typeof a !== 'string' || typeof b !== 'string') {
    return false;
  }
  let mismatch = a.length === b.length ? 0 : 1;
  const maxLen = Math.max(a.length, b.length);
  for (let i = 0; i < maxLen; i++) {
    const charA = i < a.length ? a.charCodeAt(i) : 0;
    const charB = i < b.length ? b.charCodeAt(i) : 0;
    mismatch |= charA ^ charB;
  }
  return mismatch === 0;
}

// 入力授業名サニタイズ（HTMLタグや危険制御文字の除去、最大長制限）
export function sanitizeLessonText(text: string, maxLength: number = 60): string {
  if (!text) return '';
  return text
    .replace(/[<>]/g, '') // HTMLタグ遮断 (XSS防止)
    // eslint-disable-next-line no-control-regex
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '') // 改行\n以外の不正制御文字を除去
    .trim()
    .slice(0, maxLength);
}
