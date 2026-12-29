import { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  Download,
  Sun,
  Moon,
  RotateCw,
  ShieldAlert,
  LayoutGrid,
  ListChecks,
  Settings,
  X,
  ChevronRight,
  SlidersHorizontal,
} from 'lucide-react';
import { SITE_CONFIG } from '../../config/site';
import type { WeekType } from '../../types/database';

interface TimetableHeaderProps {
  isOnline: boolean;
  isDemo?: boolean;
  showInstallBtn: boolean;
  handleInstallClick: () => void;
  toggleDarkMode: () => void;
  isDark: boolean;
  viewMode: 'week' | 'day';
  setViewMode: (mode: 'week' | 'day') => void;
  selectedWeek: WeekType;
  setSelectedWeek: (week: WeekType) => void;
  hasDataForNextWeek: boolean;
  isShowingNextWeekInCurrent?: boolean;
  onRefresh: () => Promise<void>;
}

export function TimetableHeader({
  isOnline,
  isDemo = false,
  showInstallBtn,
  handleInstallClick,
  toggleDarkMode,
  isDark,
  viewMode,
  setViewMode,
  selectedWeek,
  setSelectedWeek,
  hasDataForNextWeek,
  isShowingNextWeekInCurrent = false,
  onRefresh,
}: TimetableHeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    }
    if (menuOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [menuOpen]);

  useEffect(() => {
    if (!menuOpen) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setMenuOpen(false);
        menuButtonRef.current?.focus();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [menuOpen]);

  return (
    <header className="relative mb-2 sm:mb-2.5 md:mb-3 max-w-7xl mx-auto w-full ipad-tight-mb">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
          <Link
            to="/"
            className="flex items-center gap-2 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-lg p-0.5"
            aria-label={`${SITE_CONFIG.siteName} ホーム`}
          >
            <div className="relative flex items-center justify-center">
              <img
                src="/favicon.svg"
                alt=""
                aria-hidden="true"
                width="32"
                height="32"
                className="w-7 h-7 sm:w-8 sm:h-8 object-contain transition-transform duration-300 group-hover:scale-105"
              />
              <div
                className={`absolute -bottom-0.5 -right-0.5 w-2 h-2 rounded-full ring-2 ring-background transition-all duration-300 ${
                  isOnline ? 'bg-emerald-500' : 'bg-amber-500'
                }`}
                title={isOnline ? 'オンライン' : 'オフライン (キャッシュ表示中)'}
              />
            </div>
            <div className="hidden sm:block">
              <h1 className="text-lg sm:text-xl md:text-2xl font-black tracking-tight text-foreground leading-none">
                {SITE_CONFIG.siteName}
              </h1>
            </div>
            <span className="sr-only sm:hidden">{SITE_CONFIG.siteName}</span>
          </Link>

          {!isOnline && (
            <span
              role="status"
              className="inline-block text-xs px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-800 dark:text-amber-200 font-bold border border-amber-500/25 whitespace-nowrap"
            >
              オフライン
            </span>
          )}

          {isDemo && (
            <span
              role="status"
              className="inline-block text-xs px-2 py-0.5 rounded-full bg-primary/10 text-primary font-bold border border-primary/25 whitespace-nowrap"
              title="Supabase 未接続のためサンプル時間割を表示中"
            >
              デモ
            </span>
          )}
        </div>

        <div className="flex items-center gap-1 sm:gap-2 shrink-0">
          <div
            className="flex p-0.5 sm:p-1 rounded-xl bg-secondary border border-border shrink-0"
            role="group"
            aria-label="表示週の切り替え"
          >
            <button
              type="button"
              onClick={() => setSelectedWeek('current')}
              aria-pressed={selectedWeek === 'current'}
              title={
                isShowingNextWeekInCurrent
                  ? '週末自動シフトにより来週の時間割を表示しています'
                  : undefined
              }
              className={`flex items-center justify-center gap-1 px-2 sm:px-3 py-1.5 min-h-[36px] sm:min-h-[38px] rounded-lg text-xs sm:text-sm transition-all font-bold whitespace-nowrap cursor-pointer active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                selectedWeek === 'current'
                  ? 'bg-background text-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <span>
                今週
                {isShowingNextWeekInCurrent && <span className="hidden sm:inline">（次週）</span>}
              </span>
              {isShowingNextWeekInCurrent && (
                <span className="sm:hidden inline-block size-1.5 rounded-full bg-primary" aria-hidden="true" />
              )}
            </button>
            <button
              type="button"
              onClick={() => setSelectedWeek('next')}
              aria-pressed={selectedWeek === 'next'}
              className={`relative flex items-center justify-center gap-1 px-2 sm:px-3 py-1.5 min-h-[36px] sm:min-h-[38px] rounded-lg text-xs sm:text-sm transition-all font-bold whitespace-nowrap cursor-pointer active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                selectedWeek === 'next'
                  ? 'bg-background text-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <span>翌週</span>
              {hasDataForNextWeek && (
                <span
                  className="inline-block size-1.5 rounded-full bg-emerald-500 ring-2 ring-background"
                  title="翌週の予定が登録されています"
                  aria-hidden="true"
                />
              )}
            </button>
          </div>

          <div
            className="flex p-0.5 sm:p-1 rounded-xl bg-secondary border border-border shrink-0"
            role="group"
            aria-label="表示モードの切り替え"
          >
            <button
              type="button"
              onClick={() => setViewMode('week')}
              aria-pressed={viewMode === 'week'}
              className={`flex items-center justify-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-1.5 min-h-[36px] sm:min-h-[38px] rounded-lg text-xs sm:text-sm transition-all font-bold whitespace-nowrap cursor-pointer active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                viewMode === 'week'
                  ? 'bg-background text-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <LayoutGrid className="size-3.5 sm:size-4 shrink-0" aria-hidden="true" />
              <span>週間</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('day')}
              aria-pressed={viewMode === 'day'}
              className={`flex items-center justify-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-1.5 min-h-[36px] sm:min-h-[38px] rounded-lg text-xs sm:text-sm transition-all font-bold whitespace-nowrap cursor-pointer active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                viewMode === 'day'
                  ? 'bg-background text-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <ListChecks className="size-3.5 sm:size-4 shrink-0" aria-hidden="true" />
              <span>今日</span>
            </button>
          </div>

          <button
            type="button"
            onClick={toggleDarkMode}
            className="size-9 sm:size-10 rounded-xl bg-secondary hover:bg-secondary/80 border border-border text-foreground transition-all flex items-center justify-center shrink-0 cursor-pointer active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            title={isDark ? 'ライトモードに切り替え' : 'ダークモードに切り替え'}
            aria-label={isDark ? 'ライトモードに切り替え' : 'ダークモードに切り替え'}
          >
            {isDark ? (
              <Sun className="size-4 text-amber-400" aria-hidden="true" />
            ) : (
              <Moon className="size-4 text-blue-600" aria-hidden="true" />
            )}
          </button>

          <div className="relative shrink-0" ref={menuRef}>
            <button
              ref={menuButtonRef}
              type="button"
              onClick={() => setMenuOpen(!menuOpen)}
              className={`size-9 sm:size-10 rounded-xl border transition-all flex items-center justify-center shrink-0 cursor-pointer active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                menuOpen
                  ? 'bg-primary text-primary-foreground border-primary shadow-sm'
                  : 'bg-secondary hover:bg-secondary/80 border-border text-foreground'
              }`}
              title="メニュー"
              aria-label="メニュー"
              aria-expanded={menuOpen}
              aria-haspopup="dialog"
            >
              <Settings className="size-4" aria-hidden="true" />
            </button>

            {menuOpen && (
              <div
                className="absolute right-0 top-full mt-2 w-64 sm:w-72 rounded-2xl border border-border bg-card/95 glass p-2.5 shadow-xl z-50 animate-fade-in text-foreground"
                role="dialog"
                aria-label="メニュー"
              >
                <div className="flex items-center justify-between pb-2 mb-2 border-b border-border/50 px-1">
                  <div className="flex items-center gap-1.5">
                    <SlidersHorizontal className="w-4 h-4 text-primary" aria-hidden="true" />
                    <span className="font-bold text-sm">メニュー</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setMenuOpen(false)}
                    className="size-8 inline-flex items-center justify-center rounded-lg hover:bg-secondary text-muted-foreground hover:text-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer"
                    aria-label="閉じる"
                  >
                    <X className="size-4" aria-hidden="true" />
                  </button>
                </div>

                <div className="space-y-1 text-sm">
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      void onRefresh();
                    }}
                    className="w-full flex items-center justify-between p-2 rounded-xl hover:bg-secondary/70 transition-colors text-left font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer"
                  >
                    <div className="flex items-center gap-2">
                      <RotateCw className="size-4 text-muted-foreground" aria-hidden="true" />
                      <span>最新情報を再読み込み</span>
                    </div>
                  </button>

                  {showInstallBtn && (
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        handleInstallClick();
                      }}
                      className="w-full flex items-center justify-between p-2 rounded-xl bg-blue-500/10 text-blue-700 dark:text-blue-300 hover:bg-blue-500/20 transition-colors text-left font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 cursor-pointer"
                    >
                      <div className="flex items-center gap-2">
                        <Download className="size-4" aria-hidden="true" />
                        <span>ホーム画面に追加</span>
                      </div>
                      <ChevronRight className="size-4 opacity-60" aria-hidden="true" />
                    </button>
                  )}

                  <Link
                    to="/admin"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center justify-between p-2 rounded-xl hover:bg-secondary/70 transition-colors font-medium border-t border-border/40 mt-1 pt-1.5 text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  >
                    <div className="flex items-center gap-2">
                      <ShieldAlert className="size-4 text-amber-500" aria-hidden="true" />
                      <span>管理者画面</span>
                    </div>
                    <ChevronRight className="size-4 text-muted-foreground" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
