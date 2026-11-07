import { Link } from 'react-router-dom'
import { Home, BookOpen, History } from 'lucide-react'

export function NotFoundScreen() {
  return (
    <div className="min-h-dvh flex items-center justify-center p-4 pt-safe pb-safe bg-background text-foreground">
      <div className="w-full max-w-md p-6 sm:p-8 rounded-2xl border border-border bg-card/80 glass shadow-xl text-center space-y-5 animate-fade-in">
        <div className="inline-flex p-1 rounded-2xl mb-1">
          <img 
            src="/favicon.svg" 
            alt="OpenTimetable アプリアイコン" 
            width="64" 
            height="64" 
            className="size-16 rounded-2xl shadow-md object-contain"
          />
        </div>

        <div className="space-y-2">
          <span className="text-xs font-mono font-bold uppercase tracking-widest text-primary">
            404 Not Found
          </span>
          <h1 className="text-xl sm:text-2xl font-black tracking-tight text-balance">ページが見つかりません</h1>
          <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed text-pretty">
            指定されたURLは移動または削除された可能性があります。URLをご確認いただくか、ホーム画面へお戻りください。
          </p>
        </div>

        <div className="pt-2">
          <Link
            to="/"
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground font-bold text-sm shadow-xs hover:opacity-90 transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer"
          >
            <Home className="size-4" />
            <span>時間割ホームへ戻る</span>
          </Link>
        </div>

        <div className="pt-2 border-t border-border/40 flex items-center justify-center gap-4 text-xs sm:text-sm text-muted-foreground font-bold">
          <Link
            to="/docs"
            className="inline-flex items-center gap-1 hover:text-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded p-1"
          >
            <BookOpen className="size-3.5" />
            <span>APIドキュメント</span>
          </Link>
          <span className="opacity-30">&middot;</span>
          <Link
            to="/changelog"
            className="inline-flex items-center gap-1 hover:text-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded p-1"
          >
            <History className="size-3.5" />
            <span>更新履歴</span>
          </Link>
        </div>
      </div>
    </div>
  )
}

