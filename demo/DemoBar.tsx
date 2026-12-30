import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  BookOpen,
  CalendarDays,
  ChevronDown,
  ChevronUp,
  Clock,
  ExternalLink,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react';
import {
  DEMO_TIME_PRESETS,
  type DemoTimePreset,
  resetDemoLessons,
} from './demoStore';
import { useToast } from '../src/hooks/useToast';

interface DemoBarProps {
  timePreset: DemoTimePreset;
  onChangeTimePreset: (preset: DemoTimePreset) => void;
}

const GITHUB_URL = 'https://github.com/sakurakun999/OpenTimetable';

export function DemoBar({ timePreset, onChangeTimePreset }: DemoBarProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [collapsed, setCollapsed] = useState(false);

  const isHome = location.pathname === '/';
  const isAdmin = location.pathname === '/admin';
  const isGuide = location.pathname === '/guide';

  const handleReset = () => {
    resetDemoLessons();
    toast('デモ用の時間割を初期サンプルに戻しました', 'info');
  };

  const handleTimeChange = (next: DemoTimePreset) => {
    onChangeTimePreset(next);
    const meta = DEMO_TIME_PRESETS.find((p) => p.id === next);
    if (meta) {
      toast(`表示時刻を「${meta.shortLabel}」に切り替えました`, 'info');
    }
    if (!isHome && !isAdmin) {
      navigate('/');
    }
  };

  if (collapsed) {
    return (
      <div className="fixed bottom-3 right-3 z-50">
        <button
          type="button"
          onClick={() => setCollapsed(false)}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-border bg-card/95 backdrop-blur-md text-foreground text-xs font-bold shadow-lg hover:bg-secondary transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <span className="size-2 rounded-full bg-primary" aria-hidden="true" />
          <span>デモ操作を開く</span>
          <ChevronUp className="size-3.5" aria-hidden="true" />
        </button>
      </div>
    );
  }

  return (
    <div
      role="region"
      aria-label="デモ操作バー"
      className="shrink-0 z-40 border-b border-border bg-card/95 backdrop-blur-md text-foreground"
    >
      <div className="max-w-7xl mx-auto px-2.5 sm:px-4 md:px-6 py-1.5 flex items-center justify-between gap-2 flex-wrap sm:flex-nowrap">
        <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-primary/10 border border-primary/25 text-primary text-xs font-bold whitespace-nowrap shrink-0">
            <span className="size-1.5 rounded-full bg-primary" aria-hidden="true" />
            <span className="hidden md:inline">体験デモ</span>
            <span className="md:hidden">デモ</span>
          </span>

          <nav aria-label="デモ画面切替" className="flex items-center gap-1">
            <Link
              to="/"
              className={`inline-flex items-center gap-1 px-2 sm:px-2.5 py-1 rounded-lg text-xs font-bold whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                isHome
                  ? 'bg-foreground text-background'
                  : 'text-muted-foreground hover:text-foreground hover:bg-secondary'
              }`}
            >
              <CalendarDays className="size-3.5 shrink-0" aria-hidden="true" />
              <span>閲覧</span>
            </Link>
            <Link
              to="/admin"
              className={`inline-flex items-center gap-1 px-2 sm:px-2.5 py-1 rounded-lg text-xs font-bold whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                isAdmin
                  ? 'bg-foreground text-background'
                  : 'text-muted-foreground hover:text-foreground hover:bg-secondary'
              }`}
            >
              <ShieldCheck className="size-3.5 shrink-0" aria-hidden="true" />
              <span>管理</span>
            </Link>
            <Link
              to="/guide"
              className={`inline-flex items-center gap-1 px-2 sm:px-2.5 py-1 rounded-lg text-xs font-bold whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                isGuide
                  ? 'bg-foreground text-background'
                  : 'text-muted-foreground hover:text-foreground hover:bg-secondary'
              }`}
            >
              <BookOpen className="size-3.5 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">使い方・導入</span>
              <span className="sm:hidden">案内</span>
            </Link>
          </nav>
        </div>

        <div className="flex items-center gap-1.5 ml-auto shrink-0">
          <label className="relative inline-flex items-center gap-1 text-xs font-semibold text-muted-foreground">
            <Clock className="size-3.5 text-primary shrink-0" aria-hidden="true" />
            <span className="sr-only">シミュレーション時刻</span>
            <select
              value={timePreset}
              onChange={(e) => handleTimeChange(e.target.value as DemoTimePreset)}
              className="h-7 pl-1.5 pr-5 rounded-lg bg-secondary border border-border text-foreground text-xs font-bold cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              {DEMO_TIME_PRESETS.map((preset) => (
                <option key={preset.id} value={preset.id}>
                  {preset.shortLabel}
                </option>
              ))}
            </select>
          </label>

          <button
            type="button"
            onClick={handleReset}
            title="デモ用データを初期サンプルに戻す"
            aria-label="デモ用データを初期サンプルに戻す"
            className="inline-flex items-center gap-1 h-7 px-2 rounded-lg bg-secondary hover:bg-secondary/80 border border-border text-xs font-bold text-foreground transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <RotateCcw className="size-3 shrink-0" aria-hidden="true" />
            <span className="hidden lg:inline">初期化</span>
          </button>

          <a
            href={GITHUB_URL}
            target="_blank"
            rel="noopener noreferrer"
            title="GitHub リポジトリを開く"
            aria-label="GitHub リポジトリを開く"
            className="hidden sm:inline-flex items-center gap-1 h-7 px-2 rounded-lg border border-border bg-secondary/60 hover:bg-secondary text-xs font-bold text-foreground transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <span>GitHub</span>
            <ExternalLink className="size-3 text-muted-foreground shrink-0" aria-hidden="true" />
          </a>

          <button
            type="button"
            onClick={() => setCollapsed(true)}
            title="デモバーを折りたたむ"
            aria-label="デモバーを折りたたむ"
            className="inline-flex items-center justify-center size-7 rounded-lg hover:bg-secondary text-muted-foreground hover:text-foreground transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <ChevronDown className="size-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
