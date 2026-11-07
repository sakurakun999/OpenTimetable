import type { Env } from '../types';
import { corsHeaders } from '../middleware/security';
import { checkRateLimit, getClientIp } from '../middleware/rateLimit';
import { getScheduleData } from '../services/lessons';

export async function handleMcpRequest(request: Request, env: Env): Promise<Response> {
  if (request.method === 'GET') {
    return new Response(
      JSON.stringify({
        name: 'OpenTimetable MCP Server',
        version: '1.0.0',
        status: 'online',
        endpoints: {
          mcp: '/mcp',
          schedule: '/api/schedule'
        }
      }),
      { status: 200, headers: corsHeaders }
    );
  }

  if (request.method !== 'POST') {
    return new Response(
      JSON.stringify({
        jsonrpc: '2.0',
        error: { code: -32600, message: 'Invalid Request: only POST is supported' },
        id: null
      }),
      { status: 405, headers: corsHeaders }
    );
  }

  // WebMCP 経由でのレート制限バイパスおよび DoS 攻撃防止
  const ip = getClientIp(request);
  if (!checkRateLimit(ip)) {
    return new Response(
      JSON.stringify({
        jsonrpc: '2.0',
        error: {
          code: -32000,
          message: 'Rate limit exceeded. Maximum 12 requests per minute.'
        },
        id: null
      }),
      { status: 429, headers: corsHeaders }
    );
  }

  let body: any;
  try {
    body = await request.json();
  } catch {
    return new Response(
      JSON.stringify({
        jsonrpc: '2.0',
        error: { code: -32700, message: 'Parse error' },
        id: null
      }),
      { status: 400, headers: corsHeaders }
    );
  }

  const id = body?.id ?? null;
  const method = body?.method;

  switch (method) {
    case 'initialize': {
      return new Response(
        JSON.stringify({
          jsonrpc: '2.0',
          id,
          result: {
            protocolVersion: '2024-11-05',
            capabilities: {
              tools: {}
            },
            serverInfo: {
              name: 'OpenTimetable MCP Server',
              version: '1.0.0'
            }
          }
        }),
        { status: 200, headers: corsHeaders }
      );
    }

    case 'notifications/initialized':
    case 'initialized': {
      return new Response(
        JSON.stringify({
          jsonrpc: '2.0',
          id,
          result: {}
        }),
        { status: 200, headers: corsHeaders }
      );
    }

    case 'tools/list': {
      return new Response(
        JSON.stringify({
          jsonrpc: '2.0',
          id,
          result: {
            tools: [
              {
                name: 'get_schedule',
                description: '学校の授業時間割を取得します。曜日や時限を指定して、登録された授業名や時程（短縮・特別時程含む正確な開始・終了時間）をJSON形式で取得できます。',
                inputSchema: {
                  type: 'object',
                  properties: {
                    day: {
                      type: 'string',
                      enum: ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'all'],
                      description: '取得する曜日（mon:月, tue:火, wed:水, thu:木, fri:金, sat:土, all:全曜日）。デフォルトは all'
                    },
                    period: {
                      type: 'number',
                      minimum: 1,
                      maximum: 7,
                      description: '特定の時限（1〜7）。省略時は指定曜日の全時限'
                    }
                  }
                }
              }
            ]
          }
        }),
        { status: 200, headers: corsHeaders }
      );
    }

    case 'tools/call': {
      const toolName = body?.params?.name;
      const args = body?.params?.arguments || {};

      if (toolName === 'get_schedule') {
        try {
          const day = args.day || 'all';
          const period = typeof args.period === 'number' ? args.period : null;
          const data = await getScheduleData(env, day, period);

          return new Response(
            JSON.stringify({
              jsonrpc: '2.0',
              id,
              result: {
                content: [
                  {
                    type: 'text',
                    text: JSON.stringify(data, null, 2)
                  }
                ]
              }
            }),
            { status: 200, headers: corsHeaders }
          );
        } catch (err: unknown) {
          console.error('MCP tool call error:', err);
          return new Response(
            JSON.stringify({
              jsonrpc: '2.0',
              id,
              result: {
                isError: true,
                content: [
                  {
                    type: 'text',
                    text: `Error retrieving schedule data: ${err instanceof Error ? err.message : String(err)}`
                  }
                ]
              }
            }),
            { status: 200, headers: corsHeaders }
          );
        }
      }

      return new Response(
        JSON.stringify({
          jsonrpc: '2.0',
          id,
          error: {
            code: -32601,
            message: `Tool not found: ${toolName}`
          }
        }),
        { status: 200, headers: corsHeaders }
      );
    }

    default: {
      return new Response(
        JSON.stringify({
          jsonrpc: '2.0',
          id,
          error: {
            code: -32601,
            message: `Method not found: ${method}`
          }
        }),
        { status: 200, headers: corsHeaders }
      );
    }
  }
}

