import { Link } from 'react-router-dom';
import { Home } from 'lucide-react';
import { useDarkMode } from '../hooks/useDarkMode';

export function NotFoundScreen() {
  useDarkMode();

  return (
    <div className="min-h-[100dvh] bg-background text-foreground flex flex-col items-center justify-center p-6 text-center">
      <div className="max-w-md w-full rounded-2xl border border-border bg-card/70 glass p-8 shadow-sm">
        <p className="text-xs font-mono font-bold tracking-widest text-muted-foreground uppercase mb-2">
          404 Not Found
        </p>
        <h1 className="text-2xl font-black tracking-tight mb-3">ページが見つかりません</h1>
        <p className="text-sm text-muted-foreground mb-6 leading-relaxed">
          指定された URL は存在しないか、移動した可能性があります。
        </p>
        <Link
          to="/"
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-primary-foreground text-sm font-bold hover:bg-primary/90 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <Home className="size-4" aria-hidden="true" />
          <span>時間割トップへ戻る</span>
        </Link>
      </div>
    </div>
  );
}
