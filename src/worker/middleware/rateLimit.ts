import type { RateLimitInfo } from '../types';

const rateLimitMap = new Map<string, RateLimitInfo>();
const LIMIT = 30;
const REFILL_RATE = 30;
const REFILL_INTERVAL = 60_000;
const ENTRY_TTL = 10 * 60 * 1000;
const MAX_RATE_LIMIT_ENTRIES = 1500;
let lastCleanup = 0;

function cleanupRateLimitMap(now: number) {
  if (now - lastCleanup < ENTRY_TTL && rateLimitMap.size < MAX_RATE_LIMIT_ENTRIES) return;
  lastCleanup = now;

  for (const [key, info] of rateLimitMap.entries()) {
    if (now - info.lastRefill > ENTRY_TTL) {
      rateLimitMap.delete(key);
    }
  }

  if (rateLimitMap.size >= MAX_RATE_LIMIT_ENTRIES) {
    const deleteCount = Math.floor(MAX_RATE_LIMIT_ENTRIES / 3);
    let i = 0;
    for (const key of rateLimitMap.keys()) {
      if (i++ >= deleteCount) break;
      rateLimitMap.delete(key);
    }
  }
}

export function getClientIp(request: Request): string {
  return request.headers.get('CF-Connecting-IP') || 'anonymous';
}

export function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  cleanupRateLimitMap(now);

  let limitInfo = rateLimitMap.get(ip);
  if (!limitInfo) {
    limitInfo = { tokens: LIMIT - 1, lastRefill: now };
    rateLimitMap.set(ip, limitInfo);
    return true;
  }

  rateLimitMap.delete(ip);
  rateLimitMap.set(ip, limitInfo);

  const elapsed = now - limitInfo.lastRefill;
  if (elapsed >= REFILL_INTERVAL) {
    const refill = Math.floor(elapsed / REFILL_INTERVAL) * REFILL_RATE;
    limitInfo.tokens = Math.min(LIMIT, limitInfo.tokens + refill);
    limitInfo.lastRefill += Math.floor(elapsed / REFILL_INTERVAL) * REFILL_INTERVAL;
  }

  if (limitInfo.tokens > 0) {
    limitInfo.tokens -= 1;
    return true;
  }

  return false;
}
