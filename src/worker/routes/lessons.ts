import type { Env } from '../types';
import { apiJsonHeaders, lessonsApiHeaders, rateLimitHeaders } from '../middleware/security';
import { checkRateLimit, getClientIp } from '../middleware/rateLimit';
import { fetchLessonsWithCache } from '../services/lessons';

export async function handleApiLessons(request: Request, env: Env): Promise<Response> {
  if (request.method !== 'GET') {
    return new Response(
      JSON.stringify({
        status: 'error',
        error: {
          code: 'METHOD_NOT_ALLOWED',
          message: 'Only GET method is allowed.',
        },
      }),
      { status: 405, headers: { ...apiJsonHeaders, 'Cache-Control': 'no-store' } },
    );
  }

  const ip = getClientIp(request);
  if (!checkRateLimit(ip)) {
    return new Response(
      JSON.stringify({
        status: 'error',
        error: {
          code: 'TOO_MANY_REQUESTS',
          message: 'Rate limit exceeded. Please try again shortly.',
        },
      }),
      { status: 429, headers: rateLimitHeaders },
    );
  }

  try {
    const { lessons, demo } = await fetchLessonsWithCache(env);
    return new Response(
      JSON.stringify({
        status: 'success',
        demo,
        lessons,
        fetched_at: new Date().toISOString(),
      }),
      {
        status: 200,
        headers: demo ? { ...apiJsonHeaders, 'Cache-Control': 'no-store' } : lessonsApiHeaders,
      },
    );
  } catch (err: unknown) {
    console.error('Lessons API Error:', err);
    return new Response(
      JSON.stringify({
        status: 'error',
        error: {
          code: 'SERVICE_UNAVAILABLE',
          message: 'Failed to retrieve timetable lessons.',
        },
      }),
      { status: 503, headers: { ...apiJsonHeaders, 'Cache-Control': 'no-store' } },
    );
  }
}
