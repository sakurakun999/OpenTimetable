import { useState } from 'react';
import { Check, Copy, Play } from 'lucide-react';
import { useToast } from '../../hooks/useToast';

const SAMPLE_RESPONSE = `{
  "status": "success",
  "data": {
    "day": "mon",
    "duration": 50,
    "schedule_type": "standard",
    "schedule_label": "通常",
    "periods": [
      {
        "period": 1,
        "start": "08:40",
        "end": "09:30",
        "lesson_name": "現文I"
      },
      {
        "period": 2,
        "start": "09:40",
        "end": "10:30",
        "lesson_name": "地理総合"
      }
    ]
  }
}`;

export function ApiTester() {
  const { toast } = useToast();
  const [day, setDay] = useState<string>('all');
  const [period, setPeriod] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [copiedResponse, setCopiedResponse] = useState(false);
  const [apiResponse, setApiResponse] = useState<string | null>(null);
  const [apiStatus, setApiStatus] = useState<number | null>(null);

  const getApiUrl = () => {
    const baseUrl = window.location.origin;
    const params = new URLSearchParams();
    if (day !== 'all') params.append('day', day);
    if (period) params.append('period', period);
    const queryString = params.toString();
    return `${baseUrl}/api/schedule${queryString ? `?${queryString}` : ''}`;
  };

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(getApiUrl());
      setCopiedUrl(true);
      toast('リクエストURLをコピーしました', 'info');
      setTimeout(() => setCopiedUrl(false), 2000);
    } catch {
      toast('コピーに失敗しました', 'error');
    }
  };

  const handleCopyResponse = async () => {
    if (!apiResponse) return;
    try {
      await navigator.clipboard.writeText(apiResponse);
      setCopiedResponse(true);
      toast('レスポンスデータをコピーしました', 'info');
      setTimeout(() => setCopiedResponse(false), 2000);
    } catch {
      toast('コピーに失敗しました', 'error');
    }
  };

  const handleTestApi = async () => {
    setLoading(true);
    setApiResponse(null);
    setApiStatus(null);
    try {
      const url = getApiUrl();
      const res = await fetch(url);
      setApiStatus(res.status);
      const data = await res.json();
      setApiResponse(JSON.stringify(data, null, 2));
    } catch (err: unknown) {
      setApiResponse(JSON.stringify({
        status: 'error',
        error: {
          code: 'FETCH_ERROR',
          message: err instanceof Error ? err.message : 'APIへの通信に失敗しました。',
          details: null
        }
      }, null, 2));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Try It Out Panel */}
      <div className="border border-border rounded-xl bg-card overflow-hidden shadow-lg shadow-black/10">
        <div className="border-b border-border bg-secondary/20 px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Play className="size-4 text-primary" />
            <span className="font-bold text-sm">APIテストツール</span>
          </div>
        </div>
        
        <div className="p-4 space-y-4">
          {/* Form Controls */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="param-day" className="text-sm font-bold text-foreground">
                曜日 (day)
              </label>
              <select
                id="param-day"
                value={day}
                onChange={(e) => setDay(e.target.value)}
                className="w-full text-base bg-background border border-border rounded-lg p-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer"
              >
                <option value="all">all (全曜日)</option>
                <option value="mon">mon (月曜日)</option>
                <option value="tue">tue (火曜日)</option>
                <option value="wed">wed (水曜日)</option>
                <option value="thu">thu (木曜日)</option>
                <option value="fri">fri (金曜日)</option>
                <option value="sat">sat (土曜日)</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="param-period" className="text-sm font-bold text-foreground">
                時限 (period)
              </label>
              <select
                id="param-period"
                value={period}
                onChange={(e) => setPeriod(e.target.value)}
                className="w-full text-base bg-background border border-border rounded-lg p-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer"
              >
                <option value="">すべて</option>
                <option value="1">1限</option>
                <option value="2">2限</option>
                <option value="3">3限</option>
                <option value="4">4限</option>
                <option value="5">5限</option>
                <option value="6">6限</option>
                <option value="7">7限</option>
              </select>
            </div>
          </div>

          {/* Request URL Box */}
          <div className="space-y-1.5">
            <span className="text-xs font-bold text-muted-foreground block">リクエスト URL</span>
            <div className="flex items-center gap-2 bg-secondary/40 border border-border rounded-lg p-2 pl-3">
              <span className="font-mono text-xs text-muted-foreground truncate select-all flex-1">
                {getApiUrl()}
              </span>
              <button
                type="button"
                onClick={handleCopyUrl}
                className="p-1.5 hover:bg-secondary rounded text-muted-foreground hover:text-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer"
                title="URLをコピー"
                aria-label="URLをコピー"
              >
                {copiedUrl ? <Check className="size-3.5 text-emerald-500" /> : <Copy className="size-3.5" />}
              </button>
            </div>
          </div>

          {/* Execution Button */}
          <button
            type="button"
            onClick={handleTestApi}
            disabled={loading}
            className="w-full bg-primary hover:bg-primary/90 text-primary-foreground font-bold py-2.5 px-4 rounded-lg text-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer"
          >
            {loading ? 'API呼び出し中…' : 'APIリクエストを送信'}
          </button>

          {/* API Response Display */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-muted-foreground">API レスポンス</span>
              {apiStatus && (
                <span className={`text-xs font-mono font-bold px-1.5 py-0.5 rounded ${
                  apiStatus >= 200 && apiStatus < 300 
                    ? 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20' 
                    : 'bg-destructive/10 text-destructive border border-destructive/20'
                }`}>
                  HTTP {apiStatus}
                </span>
              )}
            </div>

            <div className="relative bg-zinc-950 text-zinc-100 rounded-lg border border-zinc-800 font-mono text-xs overflow-hidden h-[340px] flex flex-col">
              <div className="absolute top-2 right-2 z-10">
                {apiResponse && (
                  <button
                    type="button"
                    onClick={handleCopyResponse}
                    className="p-1.5 bg-zinc-900/80 hover:bg-zinc-800 rounded border border-zinc-800 text-zinc-400 hover:text-zinc-100 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer"
                    title="レスポンスをコピー"
                    aria-label="レスポンスをコピー"
                  >
                    {copiedResponse ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                )}
              </div>
              <pre className="p-4 overflow-y-auto flex-1 select-text">
                <code>
                  {apiResponse || (
                    <span className="text-zinc-500 italic">
                      「APIリクエストを送信」を押すと、ここに結果が表示されます。
                    </span>
                  )}
                </code>
              </pre>
            </div>
          </div>
        </div>
      </div>

      {/* Sample Response Box */}
      <div className="border border-border rounded-xl bg-card overflow-hidden">
        <div className="border-b border-border bg-secondary/10 px-4 py-2.5">
          <span className="font-semibold text-xs text-muted-foreground">レスポンスのサンプル (200 OK)</span>
        </div>
        <div className="bg-zinc-950 p-4 font-mono text-xs text-zinc-300 overflow-x-auto border-t border-zinc-800">
          <pre><code>{SAMPLE_RESPONSE}</code></pre>
        </div>
      </div>
    </div>
  );
}
