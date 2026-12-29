import { SITE_CONFIG } from '../../config/site';
import type { Env } from '../types';

const PERMISSIONS_POLICY = 'camera=(), microphone=(), geolocation=()';

function extractSupabaseOrigins(env?: Partial<Env>): { httpsOrigin: string; wssOrigin: string } {
  const raw = env?.SUPABASE_URL?.trim();
  if (raw) {
    try {
      const parsed = new URL(raw);
      return {
        httpsOrigin: parsed.origin,
        wssOrigin: `wss://${parsed.host}`,
      };
    } catch {
      // fallback below
    }
  }
  return {
    httpsOrigin: 'https://*.supabase.co',
    wssOrigin: 'wss://*.supabase.co',
  };
}

function extractCustomFontOrigin(): string {
  const raw = SITE_CONFIG.customFontStylesheetUrl?.trim();
  if (!raw) return '';
  try {
    const parsed = new URL(raw);
    if (parsed.protocol === 'https:') {
      return ` ${parsed.origin}`;
    }
  } catch {
    // ignore invalid URL
  }
  return '';
}

export function buildContentSecurityPolicy(env?: Partial<Env>): string {
  const { httpsOrigin, wssOrigin } = extractSupabaseOrigins(env);
  const customFontOrigin = extractCustomFontOrigin();
  const extraFontHost = customFontOrigin.includes('fonts.googleapis.com')
    ? `${customFontOrigin} https://fonts.gstatic.com`
    : customFontOrigin;

  return `default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'${customFontOrigin}; font-src 'self'${extraFontHost} data:; img-src 'self' data: https:; connect-src 'self' ${httpsOrigin} ${wssOrigin}; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none';`;
}

export const commonSecurityHeaders: Record<string, string> = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': PERMISSIONS_POLICY,
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
};

export const apiJsonHeaders: Record<string, string> = {
  ...commonSecurityHeaders,
  'Content-Type': 'application/json; charset=utf-8',
  'X-Frame-Options': 'DENY',
  'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none';",
};

export const lessonsApiHeaders: Record<string, string> = {
  ...apiJsonHeaders,
  'Cache-Control': 'public, max-age=30, s-maxage=60, stale-while-revalidate=120',
};

export const rateLimitHeaders: Record<string, string> = {
  ...apiJsonHeaders,
  'Retry-After': '60',
  'Cache-Control': 'no-store',
};
