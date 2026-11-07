import type { Env } from '../types';
import { corsHeaders, apiResponseHeaders, isMarkdownRequested, createMarkdownResponse } from '../middleware/security';
import { checkRateLimit, getClientIp, isIpLockedOut, recordAuthFailure, clearAuthFailures } from '../middleware/rateLimit';
import { getScheduleData, syncLessonsWithApiKey, recordSyncAuditLog } from '../services/lessons';
import { generateScheduleMarkdown } from '../../lib/markdownGenerator';
import type { WeekType } from '../../types/database';

export async function handleApiSchedule(request: Request, env: Env, url: URL): Promise<Response> {
  // 1. OPTIONS メソッド (プリフライト)
  if (request.method === 'OPTIONS') {
    return new Response(null, {
      status: 204,
      headers: corsHeaders
    });
  }

  const ip = getClientIp(request);
  const userAgent = request.headers.get('User-Agent') || '';

  // 2. GET メソッド (時間割取得)
  if (request.method === 'GET') {
    // レート制限チェック
    if (!checkRateLimit(ip)) {
      return new Response(
        JSON.stringify({
          status: 'error',
          error: {
            code: 'TOO_MANY_REQUESTS',
            message: 'Rate limit exceeded. You are allowed 12 requests per minute.',
            details: null
          }
        }),
        { status: 429, headers: corsHeaders }
      );
    }

    const dayParam = url.searchParams.get('day') || 'all';
    const periodParam = url.searchParams.get('period');
    const weekParam = url.searchParams.get('week') || 'current';

    const validDays = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'all'];
    if (!validDays.includes(dayParam)) {
      return new Response(
        JSON.stringify({
          status: 'error',
          error: {
            code: 'BAD_REQUEST',
            message: `Invalid 'day' parameter. Must be one of: ${validDays.join(', ')}`,
            details: null
          }
        }),
        { status: 400, headers: corsHeaders }
      );
    }

    const validWeeks = ['current', 'next', 'all'];
    if (!validWeeks.includes(weekParam)) {
      return new Response(
        JSON.stringify({
          status: 'error',
          error: {
            code: 'BAD_REQUEST',
            message: `Invalid 'week' parameter. Must be one of: ${validWeeks.join(', ')}`,
            details: null
          }
        }),
        { status: 400, headers: corsHeaders }
      );
    }

    let periodNum: number | null = null;
    if (periodParam !== null) {
      if (!/^[1-7]$/.test(periodParam)) {
        return new Response(
          JSON.stringify({
            status: 'error',
            error: {
              code: 'BAD_REQUEST',
              message: "Invalid 'period' parameter. Must be an integer between 1 and 7.",
              details: null
            }
          }),
          { status: 400, headers: corsHeaders }
        );
      }
      periodNum = parseInt(periodParam, 10);
    }

    try {
      const data = await getScheduleData(env, dayParam, periodNum, weekParam);
      if (isMarkdownRequested(request)) {
        return createMarkdownResponse(generateScheduleMarkdown(data), 200, {
          'Cache-Control': 'public, max-age=300, s-maxage=1800'
        });
      }
      return new Response(
        JSON.stringify({
          status: 'success',
          data
        }),
        { status: 200, headers: apiResponseHeaders }
      );
    } catch (err: unknown) {
      console.error('API Error:', err);
      return new Response(
        JSON.stringify({
          status: 'error',
          error: {
            code: 'INTERNAL_SERVER_ERROR',
            message: 'An internal server error occurred while retrieving the schedule.',
            details: null
          }
        }),
        { status: 500, headers: corsHeaders }
      );
    }
  }

  // 3. POST メソッド (時間割一括更新 / Excelマクロ・外部API連携)
  if (request.method === 'POST') {
    // 【防御層 1】IPロックアウト検証（ブルートフォース攻撃遮断）
    if (isIpLockedOut(ip)) {
      await recordSyncAuditLog(env, 'blocked', null, 0, ip, userAgent, 'IP temporarily locked out due to multiple failed authentication attempts');
      return new Response(
        JSON.stringify({
          status: 'error',
          error: {
            code: 'FORBIDDEN_LOCKED_OUT',
            message: 'アクセスが一時的に遮断されています。認証失敗が連続して検出されたため、15分後に再度お試しください。',
            details: null
          }
        }),
        { status: 403, headers: corsHeaders }
      );
    }

    // 【防御層 2】ペイロードサイズ上限防御 (DoS防止: 最大32KB)
    const contentLength = parseInt(request.headers.get('Content-Length') || '0', 10);
    if (contentLength > 32768) {
      recordAuthFailure(ip);
      await recordSyncAuditLog(env, 'failed', null, 0, ip, userAgent, 'Payload size exceeded 32KB');
      return new Response(
        JSON.stringify({
          status: 'error',
          error: {
            code: 'PAYLOAD_TOO_LARGE',
            message: 'リクエストデータが許容上限（32KB）を超過しています。',
            details: null
          }
        }),
        { status: 413, headers: corsHeaders }
      );
    }

    // 【防御層 3】リプレイ攻撃防御 (タイムスタンプ検証: 300秒以内のリクエストのみ許可)
    const timestampHeader = request.headers.get('x-timestamp');
    if (timestampHeader) {
      const reqTimestamp = parseInt(timestampHeader, 10);
      const currentTimestamp = Math.floor(Date.now() / 1000);
      // ±300秒 (5分) を超えていれば期限切れとして遮断
      if (isNaN(reqTimestamp) || Math.abs(currentTimestamp - reqTimestamp) > 300) {
        const failure = recordAuthFailure(ip);
        await recordSyncAuditLog(env, 'failed', null, 0, ip, userAgent, `Expired or invalid timestamp: ${timestampHeader}`);
        return new Response(
          JSON.stringify({
            status: 'error',
            error: {
              code: 'REQUEST_EXPIRED',
              message: 'リクエストの有効期限（5分）が切れているか、端末の時計がずれています。',
              details: {
                remainingAttempts: failure.remainingAttempts
              }
            }
          }),
          { status: 401, headers: corsHeaders }
        );
      }
    }

    // 【防御層 4】APIキーの存在検証
    const xApiKey = request.headers.get('x-api-key');
    const authHeader = request.headers.get('Authorization');
    let apiKey = xApiKey || '';
    if (!apiKey && authHeader && authHeader.toLowerCase().startsWith('bearer ')) {
      apiKey = authHeader.substring(7).trim();
    }

    if (!apiKey || apiKey.length < 16 || apiKey.length > 128) {
      const failure = recordAuthFailure(ip);
      await recordSyncAuditLog(env, 'failed', null, 0, ip, userAgent, 'Missing or invalid API key format');
      return new Response(
        JSON.stringify({
          status: 'error',
          error: {
            code: 'UNAUTHORIZED',
            message: '有効な API キーが指定されていません。ヘッダー "x-api-key" をご確認ください。',
            details: {
              remainingAttempts: failure.remainingAttempts
            }
          }
        }),
        { status: 401, headers: corsHeaders }
      );
    }

    // 【防御層 5】JSON構造・スキーマ検証
    let body: any;
    try {
      body = await request.json();
    } catch {
      recordAuthFailure(ip);
      await recordSyncAuditLog(env, 'failed', null, 0, ip, userAgent, 'Malformed JSON payload');
      return new Response(
        JSON.stringify({
          status: 'error',
          error: {
            code: 'BAD_REQUEST',
            message: 'JSONフォーマットが不正です。',
            details: null
          }
        }),
        { status: 400, headers: corsHeaders }
      );
    }

    const weekType: WeekType = (body.week_type === 'next' || body.week === 'next') ? 'next' : 'current';
    const lessons = Array.isArray(body.lessons) ? body.lessons : null;

    if (!lessons) {
      return new Response(
        JSON.stringify({
          status: 'error',
          error: {
            code: 'BAD_REQUEST',
            message: 'リクエストボディに "lessons" 配列が含まれていません。',
            details: null
          }
        }),
        { status: 400, headers: corsHeaders }
      );
    }

    if (lessons.length > 40) {
      return new Response(
        JSON.stringify({
          status: 'error',
          error: {
            code: 'BAD_REQUEST',
            message: 'コマ数が許容上限（40コマ）を超過しています。',
            details: null
          }
        }),
        { status: 400, headers: corsHeaders }
      );
    }

    // 【防御層 6】同期実行と監査ログ記録
    try {
      const result = await syncLessonsWithApiKey(env, apiKey, weekType, lessons);

      // 成功時: IPの失敗カウントをクリア
      clearAuthFailures(ip);

      // 監査ログに成功記録
      await recordSyncAuditLog(env, 'success', weekType, result.inserted_count, ip, userAgent);

      return new Response(
        JSON.stringify({
          status: 'success',
          message: `${result.inserted_count}コマの時間割（${weekType === 'next' ? '翌週分' : '今週分'}）を正常に更新・反映しました。`,
          data: result
        }),
        { status: 200, headers: corsHeaders }
      );
    } catch (err: unknown) {
      console.error('POST /api/schedule Error:', err);
      const errMsg = err instanceof Error ? err.message : 'Failed to sync schedule.';
      const isAuthErr = errMsg.toLowerCase().includes('unauthorized') || errMsg.toLowerCase().includes('api key') || errMsg.toLowerCase().includes('row-level security');
      
      const failure = recordAuthFailure(ip);
      const status = isAuthErr ? 401 : 400;

      // 監査ログに失敗記録
      await recordSyncAuditLog(env, 'failed', weekType, 0, ip, userAgent, errMsg);

      return new Response(
        JSON.stringify({
          status: 'error',
          error: {
            code: isAuthErr ? 'UNAUTHORIZED' : 'SYNC_FAILED',
            message: isAuthErr ? 'APIキーの検証に失敗しました。正しいキーを指定してください。' : errMsg,
            details: {
              remainingAttempts: failure.remainingAttempts
            }
          }
        }),
        { status, headers: corsHeaders }
      );
    }
  }

  // 4. その他のメソッド
  return new Response(
    JSON.stringify({
      status: 'error',
      error: {
        code: 'METHOD_NOT_ALLOWED',
        message: 'Only GET, POST, and OPTIONS methods are allowed.',
        details: null
      }
    }),
    { status: 405, headers: corsHeaders }
  );
}
