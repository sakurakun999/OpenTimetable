import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  CalendarCheck,
  Copy,
  Download,
  LogOut,
  MoreHorizontal,
  RotateCcw,
  Upload,
} from 'lucide-react';
import type { WeekType } from '../../types/database';

interface AdminOverflowMenuProps {
  adminWeek: WeekType;
  hasDataForNextWeek: boolean;
  hasSaturdayData: boolean;
  showSaturday: boolean;
  onToggleSaturday: () => void;
  onCopyCurrentToNext: () => void;
  onRolloverWeek: () => void;
  onExportJson: () => void;
  onImportJsonClick: () => void;
  onReset: () => void;
  onLogout: () => void;
}

export function AdminOverflowMenu({
  adminWeek,
  hasDataForNextWeek,
  hasSaturdayData,
  showSaturday,
  onToggleSaturday,
  onCopyCurrentToNext,
  onRolloverWeek,
  onExportJson,
  onImportJsonClick,
  onReset,
  onLogout,
}: AdminOverflowMenuProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (event: PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('pointerdown', handleClickOutside);
    return () => document.removeEventListener('pointerdown', handleClickOutside);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open]);

  const weekLabel = adminWeek === 'next' ? '翌週' : '今週';

  return (
    <div className="relative shrink-0" ref={containerRef}>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label="その他の操作"
        className={`inline-flex items-center justify-center gap-1.5 size-9 sm:w-auto sm:px-3 min-h-[38px] rounded-xl border text-xs sm:text-sm font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
          open
            ? 'bg-foreground text-background border-foreground'
            : 'bg-secondary border-border text-foreground hover:bg-secondary/80'
        }`}
      >
        <MoreHorizontal className="size-4 shrink-0" />
        <span className="hidden sm:inline">その他</span>
      </button>

      {open && (
        <div
          role="menu"
          aria-label="その他の管理操作"
          className="absolute right-0 top-full mt-2 w-64 sm:w-72 rounded-xl border border-border bg-card shadow-xl p-1.5 z-50 animate-fade-in text-foreground"
        >
          <div className="px-2.5 pt-1.5 pb-1 text-xs font-semibold text-muted-foreground select-none">
            表示設定
          </div>
          <button
            type="button"
            role="menuitemcheckbox"
            aria-checked={showSaturday}
            onClick={onToggleSaturday}
            className="w-full flex items-center justify-between gap-3 px-2.5 py-2.5 rounded-lg hover:bg-secondary/70 transition-colors text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <div className="min-w-0">
              <div className="text-sm font-bold text-foreground whitespace-nowrap">土曜列を表示</div>
              {hasSaturdayData && (
                <div className="text-xs text-muted-foreground mt-0.5">土曜の授業あり</div>
              )}
            </div>
            <span
              aria-hidden="true"
              className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors duration-200 ${
                showSaturday ? 'bg-primary' : 'bg-muted-foreground/30'
              }`}
            >
              <span
                className={`inline-block size-3.5 rounded-full bg-white shadow-xs transition-transform duration-200 ${
                  showSaturday ? 'translate-x-[18px]' : 'translate-x-[3px]'
                }`}
              />
            </span>
          </button>

          <div className="border-t border-border/60 mt-1 pt-1">
            <div className="px-2.5 pt-1 pb-1 text-xs font-semibold text-muted-foreground select-none">
              週データ操作
            </div>
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                onCopyCurrentToNext();
              }}
              className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg hover:bg-secondary/70 transition-colors text-left text-sm font-semibold text-foreground cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <Copy className="size-4 text-muted-foreground shrink-0" />
              <span className="inline-flex items-center gap-1 whitespace-nowrap">
                <span>今週</span>
                <ArrowRight className="size-3.5 text-muted-foreground shrink-0" aria-hidden="true" />
                <span>翌週へ複製</span>
              </span>
            </button>

            <button
              type="button"
              role="menuitem"
              disabled={!hasDataForNextWeek}
              onClick={() => {
                setOpen(false);
                onRolloverWeek();
              }}
              className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg hover:bg-secondary/70 disabled:opacity-45 disabled:cursor-not-allowed disabled:hover:bg-transparent transition-colors text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <span className="inline-flex items-center gap-2.5 min-w-0">
                <CalendarCheck className="size-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span className="inline-flex items-center gap-1 text-sm font-semibold text-foreground whitespace-nowrap">
                  <span>翌週</span>
                  <ArrowRight className="size-3.5 text-muted-foreground shrink-0" aria-hidden="true" />
                  <span>今週へ反映</span>
                </span>
              </span>
              {!hasDataForNextWeek && (
                <span className="text-xs text-muted-foreground whitespace-nowrap shrink-0">
                  未登録
                </span>
              )}
            </button>
          </div>

          <div className="border-t border-border/60 mt-1 pt-1">
            <div className="px-2.5 pt-1 pb-1 text-xs font-semibold text-muted-foreground select-none">
              バックアップ (JSON)
            </div>
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                onExportJson();
              }}
              className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg hover:bg-secondary/70 transition-colors text-left text-sm font-semibold text-foreground cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <Download className="size-4 text-muted-foreground shrink-0" />
              <span>JSON で書き出し</span>
            </button>
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                onImportJsonClick();
              }}
              className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg hover:bg-secondary/70 transition-colors text-left text-sm font-semibold text-foreground cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <Upload className="size-4 text-muted-foreground shrink-0" />
              <span>JSON から読み込み</span>
            </button>
          </div>

          <div className="border-t border-border/60 mt-1 pt-1">
            <div className="px-2.5 pt-1 pb-1 text-xs font-semibold text-muted-foreground select-none">
              メンテナンス
            </div>
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                onReset();
              }}
              className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 transition-colors text-left text-sm font-semibold cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 whitespace-nowrap"
            >
              <RotateCcw className="size-4 shrink-0" />
              <span>{weekLabel}を初期リセット</span>
            </button>
          </div>

          <div className="sm:hidden border-t border-border/60 mt-1 pt-1">
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                onLogout();
              }}
              className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 transition-colors text-left text-sm font-semibold cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 whitespace-nowrap"
            >
              <LogOut className="size-4 shrink-0" />
              <span>ログアウト</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
