import type { Env } from './worker/types';
import {
  contentSecurityPolicy,
  widgetContentSecurityPolicy,
  optionsHeaders,
  isMarkdownRequested,
  getBaseUrl,
  createMarkdownResponse
} from './worker/middleware/security';
import { fetchLessonsWithCache } from './worker/services/lessons';
import { handleMcpRequest } from './worker/routes/mcp';
import { handleApiSchedule } from './worker/routes/schedule';
import {
  generateHomeMarkdown,
  generateDocsMarkdown,
  generateChangelogMarkdown,
  generateAdminMarkdown,
  generateNotFoundMarkdown,
  generateLlmsTxt
} from './lib/markdownGenerator';

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    // OPTIONSプリフライトの処理（/api/schedule および /mcp 共通）
    if (request.method === 'OPTIONS') {
      return new Response(null, {
        status: 204,
        headers: optionsHeaders
      });
    }

    // 1. /mcp エンドポイント (WebMCP / Model Context Protocol)
    if (url.pathname === '/mcp') {
      return handleMcpRequest(request, env);
    }

    // 2. /api/schedule エンドポイント
    if (url.pathname === '/api/schedule') {
      return handleApiSchedule(request, env, url);
    }

    // 3. /llms.txt または /.well-known/llms.txt
    if (url.pathname === '/llms.txt' || url.pathname === '/.well-known/llms.txt') {
      const baseUrl = getBaseUrl(request);
      return createMarkdownResponse(generateLlmsTxt(baseUrl));
    }

    // 4. 静的アセットへのアクセス保護
    // 静的ファイル提供は GET / HEAD のみ許可し、予期せぬ POST 等によるエラーを防止
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      return new Response('Not Found', { status: 404 });
    }

    // 5. コンテンツネゴシエーション (Accept: text/markdown)
    if (isMarkdownRequested(request)) {
      const baseUrl = getBaseUrl(request);
      const pathname = url.pathname.replace(/\/$/, '') || '/';

      if (pathname === '/') {
        try {
          const lessons = await fetchLessonsWithCache(env);
          return createMarkdownResponse(generateHomeMarkdown(lessons, baseUrl));
        } catch {
          return createMarkdownResponse(generateHomeMarkdown([], baseUrl));
        }
      }

      if (pathname === '/docs') {
        return createMarkdownResponse(generateDocsMarkdown(baseUrl));
      }

      if (pathname === '/changelog') {
        return createMarkdownResponse(generateChangelogMarkdown(baseUrl));
      }

      if (pathname === '/admin') {
        return createMarkdownResponse(generateAdminMarkdown(baseUrl));
      }

      // 静的ファイル（robots.txt, sitemap.xml, 画像等）に明示的拡張子がある場合は静的アセットを返却
      if (url.pathname.includes('.')) {
        return await env.ASSETS.fetch(request);
      }

      // 未定義のSPAルート
      return createMarkdownResponse(generateNotFoundMarkdown(url.pathname, baseUrl), 404);
    }

    // 6. 通常のHTML / ブラウザアクセス (SPA静的アセット)
    try {
      const response = await env.ASSETS.fetch(request);
      const contentType = response.headers.get('Content-Type') || '';

      // HTML レスポンスの場合、セキュリティヘッダー、Vary: Accept と Link を付与
      if (contentType.includes('text/html')) {
        const newHeaders = new Headers(response.headers);
        const existingVary = newHeaders.get('Vary');
        newHeaders.set('Vary', existingVary ? `${existingVary}, Accept` : 'Accept');
        
        // Link header for discovery
        newHeaders.set('Link', `<${url.pathname}>; rel="alternate"; type="text/markdown"`);
        
        const isWidget = url.pathname.startsWith('/widget');

        // セキュリティヘッダーの注入 (クリックジャッキング、XSS、MIMEスニッフィング防御)
        newHeaders.set('X-Content-Type-Options', 'nosniff');
        newHeaders.set('Referrer-Policy', 'strict-origin-when-cross-origin');
        newHeaders.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
        
        if (isWidget) {
          // ウィジェットは iOS WidgetWeb や外部アプリの iframe 埋め込みを許可
          newHeaders.delete('X-Frame-Options');
          newHeaders.set('Content-Security-Policy', widgetContentSecurityPolicy);
        } else {
          newHeaders.set('X-Frame-Options', 'DENY');
          newHeaders.set('Content-Security-Policy', contentSecurityPolicy);
        }
        
        return new Response(response.body, {
          status: response.status,
          statusText: response.statusText,
          headers: newHeaders
        });
      }

      return response;
    } catch (assetsErr) {
      console.error('Assets fetch error:', assetsErr);
      return new Response('Not Found', { status: 404 });
    }
  }
};
