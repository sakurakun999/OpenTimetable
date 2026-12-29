import type { Env } from './worker/types';
import { buildContentSecurityPolicy, commonSecurityHeaders } from './worker/middleware/security';
import { handleApiLessons } from './worker/routes/lessons';

const KNOWN_SPA_ROUTES = new Set(['/', '/admin']);

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    try {
      const url = new URL(request.url);
      const normalizedPath = url.pathname.replace(/\/$/, '') || '/';

      if (url.pathname === '/api/lessons') {
        return handleApiLessons(request, env);
      }

      if (request.method !== 'GET' && request.method !== 'HEAD') {
        return new Response('Method Not Allowed', {
          status: 405,
          headers: commonSecurityHeaders,
        });
      }

      const response = await env.ASSETS.fetch(request);
      const contentType = response.headers.get('Content-Type') || '';
      const newHeaders = new Headers(response.headers);

      for (const [k, v] of Object.entries(commonSecurityHeaders)) {
        newHeaders.set(k, v);
      }

      if (contentType.includes('text/html')) {
        const isKnownRoute = KNOWN_SPA_ROUTES.has(normalizedPath);

        newHeaders.set('X-Frame-Options', 'DENY');
        newHeaders.set('Content-Security-Policy', buildContentSecurityPolicy(env));

        if (normalizedPath === '/admin' || !isKnownRoute) {
          newHeaders.set('X-Robots-Tag', 'noindex, nofollow');
        }

        const status = isKnownRoute ? response.status : 404;

        return new Response(response.body, {
          status,
          statusText: isKnownRoute ? response.statusText : 'Not Found',
          headers: newHeaders,
        });
      }

      return new Response(response.body, {
        status: response.status,
        statusText: response.statusText,
        headers: newHeaders,
      });
    } catch (err) {
      console.error('Unhandled Worker error:', err);
      return new Response('Internal Server Error', {
        status: 500,
        headers: {
          ...commonSecurityHeaders,
          'Content-Type': 'text/plain; charset=utf-8',
          'Cache-Control': 'no-store',
        },
      });
    }
  },
};
