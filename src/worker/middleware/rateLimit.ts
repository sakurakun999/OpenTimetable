import type { RateLimitInfo } from '../types';

const rateLimitMap = new Map<string, RateLimitInfo>();
const LIMIT = 12;
const REFILL_RATE = 12;
const REFILL_INTERVAL = 60000; // 1分 (60秒)
const ENTRY_TTL = 10 * 60 * 1000; // 10分
const MAX_RATE_LIMIT_ENTRIES = 1500; // メモリ枯渇DoS防止の上限
let lastCleanup = Date.now();

// ----------------------------------------------------
// ブルートフォース防御＆IPロックアウト機構
// ----------------------------------------------------
interface AuthFailureInfo {
  failures: number;
  lastFailure: number;
  blockedUntil: number;
}

const authFailureMap = new Map<string, AuthFailureInfo>();
const MAX_FAILURES = 3; // 3回連続失敗で遮断
const LOCKOUT_DURATION_MS = 15 * 60 * 1000; // 15分間完全ブロック
const FAILURE_EXPIRY_MS = 10 * 60 * 1000; // 10分経過でリセット

function cleanupRateLimitMap(now: number) {
  if (now - lastCleanup < ENTRY_TTL && rateLimitMap.size < MAX_RATE_LIMIT_ENTRIES) return;
  lastCleanup = now;

  for (const [key, info] of rateLimitMap.entries()) {
    if (now - info.lastRefill > ENTRY_TTL) {
      rateLimitMap.delete(key);
    }
  }

  // 認証失敗リストのクリーンアップ
  for (const [ip, info] of authFailureMap.entries()) {
    if (now > info.blockedUntil && (now - info.lastFailure > FAILURE_EXPIRY_MS)) {
      authFailureMap.delete(ip);
    }
  }

  // 上限超過時は古いエントリを強制パージ（Unbounded Growth防止）
  if (rateLimitMap.size >= MAX_RATE_LIMIT_ENTRIES) {
    const deleteCount = Math.floor(MAX_RATE_LIMIT_ENTRIES / 3);
    let i = 0;
    for (const key of rateLimitMap.keys()) {
      if (i++ >= deleteCount) break;
      rateLimitMap.delete(key);
    }
  }
}

// IP取得ヘルパー
export function getClientIp(request: Request): string {
  return request.headers.get('CF-Connecting-IP') || 
         request.headers.get('x-real-ip') || 
         'anonymous';
}

// レート制限チェック (GET /api/schedule 用)
export function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  cleanupRateLimitMap(now);

  let limitInfo = rateLimitMap.get(ip);
  if (!limitInfo) {
    limitInfo = { tokens: LIMIT - 1, lastRefill: now };
    rateLimitMap.set(ip, limitInfo);
    return true;
  }

  const elapsed = now - limitInfo.lastRefill;
  if (elapsed >= REFILL_INTERVAL) {
    const refill = Math.floor(elapsed / REFILL_INTERVAL) * REFILL_RATE;
    limitInfo.tokens = Math.min(LIMIT, limitInfo.tokens + refill);
    limitInfo.lastRefill = limitInfo.lastRefill + Math.floor(elapsed / REFILL_INTERVAL) * REFILL_INTERVAL;
  }

  if (limitInfo.tokens > 0) {
    limitInfo.tokens -= 1;
    return true;
  }

  return false;
}

// IPがロックアウトされているか検証
export function isIpLockedOut(ip: string): boolean {
  const info = authFailureMap.get(ip);
  if (!info) return false;
  if (info.blockedUntil > Date.now()) {
    return true;
  }
  if (info.blockedUntil > 0 && info.blockedUntil <= Date.now()) {
    authFailureMap.delete(ip);
  }
  return false;
}

// 認証失敗を記録（3回失敗で15分ロックアウト）
export function recordAuthFailure(ip: string): { isBlocked: boolean; remainingAttempts: number } {
  const now = Date.now();
  let info = authFailureMap.get(ip);
  if (!info) {
    info = { failures: 1, lastFailure: now, blockedUntil: 0 };
    authFailureMap.set(ip, info);
    return { isBlocked: false, remainingAttempts: MAX_FAILURES - 1 };
  }

  // 前回の失敗から10分以上経過していればリセット
  if (now - info.lastFailure > FAILURE_EXPIRY_MS) {
    info.failures = 1;
    info.lastFailure = now;
    info.blockedUntil = 0;
    return { isBlocked: false, remainingAttempts: MAX_FAILURES - 1 };
  }

  info.failures += 1;
  info.lastFailure = now;

  if (info.failures >= MAX_FAILURES) {
    info.blockedUntil = now + LOCKOUT_DURATION_MS;
    return { isBlocked: true, remainingAttempts: 0 };
  }

  return { isBlocked: false, remainingAttempts: MAX_FAILURES - info.failures };
}

// 認証成功時に失敗カウントを消去
export function clearAuthFailures(ip: string): void {
  authFailureMap.delete(ip);
}
