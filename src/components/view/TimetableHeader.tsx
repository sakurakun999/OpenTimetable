import { useState, useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { 
  Download, 
  Sun, 
  Moon, 
  RotateCw, 
  ShieldAlert, 
  Sparkles, 
  LayoutGrid, 
  ListChecks, 
  BookOpen, 
  Settings, 
  X, 
  History, 
  FileText, 
  ChevronRight,
  SlidersHorizontal
} from 'lucide-react'
import { UserSettings, WeekType } from '../../types/database'

interface TimetableHeaderProps {
  isOnline: boolean
  showInstallBtn: boolean
  handleInstallClick: () => void
  toggleDarkMode: () => void
  isDark: boolean
  userSettings: UserSettings | null
  isPersonalized: boolean
  togglePersonalized: () => void
  viewMode: 'week' | 'day'
  setViewMode: (mode: 'week' | 'day') => void
  selectedWeek: WeekType
  setSelectedWeek: (week: WeekType) => void
  hasDataForNextWeek: boolean
  toast: (message: string, type: 'success' | 'error' | 'info') => void
  onOpenSettings?: () => void
  onOpenTerms?: () => void
}

export function TimetableHeader({
  isOnline,
  showInstallBtn,
  handleInstallClick,
  toggleDarkMode,
  isDark,
  userSettings,
  isPersonalized,
  togglePersonalized,
  viewMode,
  setViewMode,
  selectedWeek,
  setSelectedWeek,
  hasDataForNextWeek,
  toast,
  onOpenSettings,
  onOpenTerms
}: TimetableHeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  // メニュー外クリックで閉じる
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false)
      }
    }
    if (menuOpen) {
      document.addEventListener('mousedown', handleClickOutside)
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [menuOpen])

  // ESCキーで閉じる
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setMenuOpen(false)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  const trackLabel = (() => {
    if (!userSettings || userSettings.track === 'none') return '全コース表示'
    const isSci = userSettings.track === 'sciences'
    const sub = userSettings.subTrack
    if (isSci) {
      return sub === 'physics' ? '理系 (物理)' : sub === 'biology' ? '理系 (生命)' : '理系'
    } else {
      return sub === 'japanese_history' ? '文系 (日本史)' : sub === 'world_history' ? '文系 (世界史)' : '文系'
    }
  })()

  return (
    <header className="relative mb-2 sm:mb-2.5 md:mb-3 max-w-7xl mx-auto w-full ipad-tight-mb">
      <div className="flex items-center justify-between gap-2">
        {/* 左: ロゴ & 接続状態 */}
        <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
          <Link 
            to="/" 
            className="flex items-center gap-2 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-lg p-0.5" 
            aria-label="OpenTimetable ホーム"
          >
            <div className="relative flex items-center justify-center">
              <img 
                src="/favicon.svg" 
                alt="OpenTimetable ロゴマーク" 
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
            {/* スマホ表示では文字を非表示にし、ボタン類の配置スペースを確保 */}
            <div className="hidden sm:block">
              <h1 className="text-lg sm:text-xl md:text-2xl font-black tracking-tight text-foreground leading-none">
                OpenTimetable
              </h1>
              <p className="text-xs text-muted-foreground font-medium tracking-wider hidden md:block mt-0.5">
                Timetable Management
              </p>
            </div>
            <span className="sr-only sm:hidden">OpenTimetable</span>
          </Link>

          {!isOnline && (
            <span className="hidden sm:inline-block text-xs px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-800 dark:text-amber-200 font-bold border border-amber-500/25">
              オフライン
            </span>
          )}
        </div>

        {/* 右: 週切り替え ＆ メイン表示切り替え ＆ ユーティリティ */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {/* 週切り替えタブ (今週 / 翌週) */}
          <div className="flex p-0.5 sm:p-1 rounded-xl bg-secondary border border-border shrink-0" role="group" aria-label="表示週の切り替え">
            <button
              type="button"
              onClick={() => setSelectedWeek('current')}
              aria-pressed={selectedWeek === 'current'}
              className={`flex items-center justify-center gap-1 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs sm:text-sm transition-all font-bold whitespace-nowrap cursor-pointer active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                selectedWeek === 'current'
                  ? 'bg-background text-foreground shadow-xs'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <span>今週</span>
            </button>
            <button
              type="button"
              onClick={() => setSelectedWeek('next')}
              aria-pressed={selectedWeek === 'next'}
              className={`relative flex items-center justify-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs sm:text-sm transition-all font-bold whitespace-nowrap cursor-pointer active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                selectedWeek === 'next'
                  ? 'bg-background text-foreground shadow-xs'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <span>翌週</span>
              {hasDataForNextWeek && (
                <span className="inline-block size-1.5 rounded-full bg-emerald-500 ring-2 ring-background" title="翌週の予定が登録されています" />
              )}
            </button>
          </div>

          {/* 表示切り替えタブ (1週間 / 今日) */}
          <div className="flex p-0.5 sm:p-1 rounded-xl bg-secondary border border-border shrink-0" role="group" aria-label="表示モードの切り替え">
            <button
              type="button"
              onClick={() => setViewMode('week')}
              aria-pressed={viewMode === 'week'}
              className={`flex items-center justify-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs sm:text-sm transition-all font-bold whitespace-nowrap cursor-pointer active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                viewMode === 'week'
                  ? 'bg-background text-foreground shadow-xs'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <LayoutGrid className="size-3.5 sm:size-4 shrink-0" />
              <span>週間</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('day')}
              aria-pressed={viewMode === 'day'}
              className={`flex items-center justify-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs sm:text-sm transition-all font-bold whitespace-nowrap cursor-pointer active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                viewMode === 'day'
                  ? 'bg-background text-foreground shadow-xs'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <ListChecks className="size-3.5 sm:size-4 shrink-0" />
              <span>今日</span>
            </button>
          </div>

          {/* テーマ切り替え (🌙/☀️) */}
          <button
            type="button"
            onClick={toggleDarkMode}
            className="size-8 sm:size-9 p-1.5 sm:p-2 rounded-xl bg-secondary hover:bg-secondary/80 border border-border text-foreground transition-all flex items-center justify-center shrink-0 cursor-pointer active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            title={isDark ? 'ライトモードに切り替え' : 'ダークモードに切り替え'}
            aria-label={isDark ? 'ライトモードに切り替え' : 'ダークモードに切り替え'}
          >
            {isDark ? <Sun className="size-4 text-amber-400" /> : <Moon className="size-4 text-blue-600" />}
          </button>

          {/* メニュー / 設定ボタン (⚙️) */}
          <div className="relative shrink-0" ref={menuRef}>
            <button
              type="button"
              onClick={() => setMenuOpen(!menuOpen)}
              className={`size-8 sm:size-9 p-1.5 sm:p-2 rounded-xl border transition-all flex items-center justify-center shrink-0 cursor-pointer active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                menuOpen 
                  ? 'bg-primary text-primary-foreground border-primary shadow-xs' 
                  : 'bg-secondary hover:bg-secondary/80 border-border text-foreground'
              }`}
              title="メニュー・設定"
              aria-label="メニュー・設定"
              aria-expanded={menuOpen}
            >
              <Settings className="size-4" />
            </button>

            {/* ドロップダウンメニュー */}
            {menuOpen && (
              <div 
                className="absolute right-0 top-full mt-2 w-72 sm:w-80 rounded-2xl border border-border bg-card/95 glass p-2.5 shadow-xl z-50 animate-fade-in text-foreground"
                role="dialog"
                aria-label="メニュー"
              >
                <div className="flex items-center justify-between pb-2 mb-2 border-b border-border/50 px-1">
                  <div className="flex items-center gap-1.5">
                    <SlidersHorizontal className="w-4 h-4 text-primary" />
                    <span className="font-bold text-sm">設定・メニュー</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setMenuOpen(false)}
                    className="p-1 rounded-lg hover:bg-secondary text-muted-foreground hover:text-foreground transition-colors"
                    aria-label="閉じる"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* マイ時間割セクション */}
                <div className="p-2.5 rounded-xl bg-secondary/50 border border-border/50 mb-2">
                  <div className="flex items-center justify-between mb-1.5">
                    <div className="flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4 text-blue-500" />
                      <span className="font-bold text-xs sm:text-sm">マイ時間割</span>
                    </div>
                    {userSettings && userSettings.track !== 'none' && (
                      <button
                        type="button"
                        onClick={togglePersonalized}
                        className={`text-xs px-2.5 py-0.5 rounded-full font-bold transition-all ${
                          isPersonalized 
                            ? 'bg-blue-600 text-white shadow-xs' 
                            : 'bg-secondary text-muted-foreground border border-border'
                        }`}
                      >
                        {isPersonalized ? 'ON' : 'OFF'}
                      </button>
                    )}
                  </div>
                  <div className="text-xs text-muted-foreground flex items-center justify-between">
                    <span>現在設定: <strong className="text-foreground">{trackLabel}</strong></span>
                    {onOpenSettings && (
                      <button
                        type="button"
                        onClick={() => {
                          setMenuOpen(false)
                          onOpenSettings()
                        }}
                        className="text-xs text-blue-600 dark:text-blue-400 font-bold hover:underline cursor-pointer"
                      >
                        変更
                      </button>
                    )}
                  </div>
                </div>

                {/* アクション一覧 */}
                <div className="space-y-1 text-sm">
                  {/* 再読み込み */}
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false)
                      if (navigator.onLine) {
                        window.location.reload()
                      } else {
                        toast('オフラインのため再読み込みできません', 'error')
                      }
                    }}
                    className="w-full flex items-center justify-between p-2 rounded-xl hover:bg-secondary/70 transition-colors text-left font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer"
                  >
                    <div className="flex items-center gap-2">
                      <RotateCw className="size-4 text-muted-foreground" />
                      <span>最新情報を再読み込み</span>
                    </div>
                  </button>

                  {/* PWAインストール */}
                  {showInstallBtn && (
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false)
                        handleInstallClick()
                      }}
                      className="w-full flex items-center justify-between p-2 rounded-xl bg-blue-500/10 text-blue-700 dark:text-blue-300 hover:bg-blue-500/20 transition-colors text-left font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 cursor-pointer"
                    >
                      <div className="flex items-center gap-2">
                        <Download className="size-4" />
                        <span>ホーム画面に追加 (アプリ化)</span>
                      </div>
                      <ChevronRight className="size-4 opacity-60" />
                    </button>
                  )}

                  {/* リンク一覧 */}
                  <Link
                    to="/docs"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center justify-between p-2 rounded-xl hover:bg-secondary/70 transition-colors font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  >
                    <div className="flex items-center gap-2">
                      <BookOpen className="size-4 text-muted-foreground" />
                      <span>APIドキュメント</span>
                    </div>
                    <ChevronRight className="size-4 text-muted-foreground" />
                  </Link>

                  <Link
                    to="/changelog"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center justify-between p-2 rounded-xl hover:bg-secondary/70 transition-colors font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  >
                    <div className="flex items-center gap-2">
                      <History className="size-4 text-muted-foreground" />
                      <span>更新履歴 (Changelog)</span>
                    </div>
                    <ChevronRight className="size-4 text-muted-foreground" />
                  </Link>

                  {onOpenTerms && (
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false)
                        onOpenTerms()
                      }}
                      className="w-full flex items-center justify-between p-2 rounded-xl hover:bg-secondary/70 transition-colors text-left font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer"
                    >
                      <div className="flex items-center gap-2">
                        <FileText className="size-4 text-muted-foreground" />
                        <span>利用規約</span>
                      </div>
                      <ChevronRight className="size-4 text-muted-foreground" />
                    </button>
                  )}

                  <Link
                    to="/admin"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center justify-between p-2 rounded-xl hover:bg-secondary/70 transition-colors font-medium border-t border-border/40 mt-1 pt-1.5 text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  >
                    <div className="flex items-center gap-2">
                      <ShieldAlert className="size-4 text-amber-500" />
                      <span>管理者ログイン</span>
                    </div>
                    <ChevronRight className="size-4 text-muted-foreground" />
                  </Link>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  )
}

