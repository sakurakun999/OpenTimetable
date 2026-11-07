import { useState, useEffect, useMemo } from 'react'
import { Link } from 'react-router-dom'
import { useLessons } from '../hooks/useLessons'
import { useDarkMode } from '../hooks/useDarkMode'
import { useToast } from '../hooks/useToast'
import { DayOfWeek, UserSettings, WeekType, DEFAULT_LESSONS } from '../types/database'
import { BookOpen, History, Sparkles, FileText, AlertCircle, RefreshCw, Info } from 'lucide-react'
import { OnboardingModal } from './OnboardingModal'
import { getActiveSchoolDay, getJSTDateString, getJSTParts } from '../lib/dateUtils'
import { usePWAInstall } from '../hooks/usePWAInstall'
import { useTimetableTime } from '../hooks/useTimetableTime'

// サブコンポーネントのインポート
import { TimetableHeader } from './view/TimetableHeader'
import { TimetableSkeleton } from './view/TimetableSkeleton'
import { WeeklyTimetable } from './view/WeeklyTimetable'
import { DailyTimetable } from './view/DailyTimetable'
import { ActiveLessonPanel } from './view/ActiveLessonPanel'
import { PWAInstallPrompt } from './ui/PWAInstallPrompt'

export function ViewScreen() {
  const { lessons, nextLessons, hasDataForNextWeek, loading, error, refetch } = useLessons()
  const { isDark, toggleDarkMode } = useDarkMode()
  const { toast } = useToast()
  
  // 表示対象の週 ('current' = 今週, 'next' = 翌週)
  const [selectedWeek, setSelectedWeek] = useState<WeekType>(() => {
    const params = new URLSearchParams(window.location.search);
    const weekParam = params.get('week');
    if (weekParam === 'current' || weekParam === 'next') return weekParam;
    const saved = localStorage.getItem('opentimetable-selected-week');
    if (saved === 'current' || saved === 'next') return saved;
    // 土日アクセス時は初期で翌週を候補にする（データがあれば優先）
    const jst = getJSTParts(new Date());
    return (jst.day === 6 || jst.day === 0) ? 'next' : 'current';
  })

  // 翌週データ有無に応じて週末の初期選択を調整
  useEffect(() => {
    localStorage.setItem('opentimetable-selected-week', selectedWeek);
  }, [selectedWeek]);

  const [viewMode, setViewMode] = useState<'week' | 'day'>(() => {
    const params = new URLSearchParams(window.location.search);
    const viewParam = params.get('view') || params.get('mode');
    if (viewParam === 'week' || viewParam === 'day') {
      return viewParam;
    }
    const saved = localStorage.getItem('opentimetable-view-mode')
    return (saved === 'week' || saved === 'day') ? saved : 'week'
  })
  
  // 初回設定・利用規約同意状態管理
  const [onboardingOpen, setOnboardingOpen] = useState(false)
  const [onboardingStep, setOnboardingStep] = useState<1 | 2>(1)
  const [userSettings, setUserSettings] = useState<UserSettings | null>(() => {
    const saved = localStorage.getItem('opentimetable-user-settings')
    if (saved) {
      try {
        return JSON.parse(saved) as UserSettings
      } catch {
        // パース失敗時は後続へ
      }
    }

    // 初回利用時のみ、URLパラメータによる初期設定（デモモード等）を安全に適用
    const params = new URLSearchParams(window.location.search);
    const hasDemo = params.has('demo');
    const hasHumanities = params.has('humanities');
    const hasSciences = params.has('sciences');

    if (hasDemo || hasHumanities || hasSciences) {
      const isSciences = hasSciences;
      const mockSettings: UserSettings = {
        track: isSciences ? 'sciences' : 'humanities',
        subTrack: isSciences ? 'physics' : 'japanese_history',
        agreedToTerms: true,
        designMode: 'default'
      };
      localStorage.setItem('opentimetable-user-settings', JSON.stringify(mockSettings));
      return mockSettings;
    }

    return null
  })

  // パーソナライズの有効/無効トグル
  const [isPersonalized, setIsPersonalized] = useState<boolean>(() => {
    const savedSettings = localStorage.getItem('opentimetable-user-settings')
    if (savedSettings) {
      try {
        const parsed = JSON.parse(savedSettings) as UserSettings
        return parsed.track !== 'none'
      } catch {
        return false
      }
    }

    const params = new URLSearchParams(window.location.search);
    if (params.has('demo') || params.has('humanities') || params.has('sciences')) {
      return true;
    }
    return false
  })

  // クエリパラメータ検出時の後処理（URLクリーンアップと通知）
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.has('demo') || params.has('humanities') || params.has('sciences')) {
      // URLを綺麗にする（クエリパラメータを除去）
      const newUrl = window.location.origin + window.location.pathname;
      window.history.replaceState({}, document.title, newUrl);

      toast('デモ設定を自動適用しました', 'success');
    }
  }, [toast]);

  // 初回表示の際に onboarding モーダルを開く
  useEffect(() => {
    if (!userSettings || !userSettings.agreedToTerms) {
      setOnboardingStep(1)
      setOnboardingOpen(true)
    } else {
      setOnboardingOpen(false)
    }
  }, [userSettings])

  // オンボーディング設定の保存処理
  const handleSaveSettings = (settings: UserSettings) => {
    localStorage.setItem('opentimetable-user-settings', JSON.stringify(settings))
    setUserSettings(settings)
    setIsPersonalized(settings.track !== 'none')
    toast('設定を保存しました', 'success')
  }

  // マイ時間割トグルの変更処理
  const togglePersonalized = () => {
    const nextVal = !isPersonalized
    setIsPersonalized(nextVal)
    toast(nextVal ? 'マイ時間割表示を有効にしました' : 'マイ時間割表示を無効にしました', 'info')
  }

  // オンライン状態管理
  const [isOnline, setIsOnline] = useState(navigator.onLine)

  // 時間割画面アクティブ状態のクラス制御 (時間割画面のみ1画面完全収容とし、他画面では縦スクロールを許可)
  useEffect(() => {
    document.documentElement.classList.add('timetable-screen-active')
    return () => {
      document.documentElement.classList.remove('timetable-screen-active')
    }
  }, [])

  // 画面状態の保存用Effect
  useEffect(() => {
    localStorage.setItem('opentimetable-view-mode', viewMode)
  }, [viewMode])

  useEffect(() => {
    const handleOnline = () => setIsOnline(true)
    const handleOffline = () => setIsOnline(false)
    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)

    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
    }
  }, [])

  // PWAインストールフック
  const { showInstallBtn, handleInstallClick, deferredPrompt } = usePWAInstall()

  // 現在選択中の週の時間割（翌週未登録時は基本時程へフォールバック）
  const displayedLessons = useMemo(() => {
    if (selectedWeek === 'next') {
      return nextLessons.length > 0 ? nextLessons : DEFAULT_LESSONS
    }
    return lessons
  }, [selectedWeek, lessons, nextLessons])

  // タイマー・時限判定カスタムフック（現在時刻・今日の曜日・進行中コマを一元管理）
  const {
    todayKey,
    currentPeriodNum,
    effectiveCurrentPeriodNum,
    isAllLessonsFinishedOfToday,
    formattedTime,
    formattedDate,
    activePeriodProgress,
    remainingMinutes,
    currentDateStr
  } = useTimetableTime(displayedLessons)

  const [selectedDay, setSelectedDay] = useState<DayOfWeek>(() => {
    const savedDay = localStorage.getItem('opentimetable-selected-day')
    const savedDate = localStorage.getItem('opentimetable-selected-day-date')
    const nowStr = getJSTDateString(new Date())
    if (savedDay && savedDate === nowStr) {
      return savedDay as DayOfWeek
    }
    return getActiveSchoolDay(new Date())
  })

  // 深夜0:00を跨いだ際、日付変更を検知して自動で新しいアクティブ曜日に更新（画面取り残し防止）
  useEffect(() => {
    const savedDate = localStorage.getItem('opentimetable-selected-day-date')
    if (savedDate && savedDate !== currentDateStr) {
      const nextActiveDay = getActiveSchoolDay(new Date())
      setSelectedDay(nextActiveDay)
      localStorage.setItem('opentimetable-selected-day', nextActiveDay)
      localStorage.setItem('opentimetable-selected-day-date', currentDateStr)
    }
  }, [currentDateStr])

  useEffect(() => {
    localStorage.setItem('opentimetable-selected-day', selectedDay)
    localStorage.setItem('opentimetable-selected-day-date', currentDateStr)
  }, [selectedDay, currentDateStr])

  // パーソナライズ化された授業名を取得するヘルパー
  const getPersonalizedLessonName = useMemo(() => {
    return (lessonName: string): string => {
      if (!isPersonalized || !userSettings || userSettings.track === 'none') {
        return lessonName
      }
      if (!lessonName.includes('\n')) {
        return lessonName
      }

      const lines = lessonName.split('\n').map(l => l.trim())
      const lineHum = lines[0] // 上（文系）
      const lineSci = lines[1] // 下（理系）



      // 文系の場合 (1行目を処理)
      if (userSettings.track === 'humanities') {
        if (userSettings.subTrack === 'japanese_history' && lineHum.includes('日本史')) {
          return '日本史'
        }
        if (userSettings.subTrack === 'world_history' && lineHum.includes('世界史')) {
          return '世界史'
        }
        return lineHum
      }

      // 理系の場合 (2行目を処理)
      if (userSettings.track === 'sciences') {
        if (userSettings.subTrack === 'physics' && lineSci.includes('物理')) {
          return '物理'
        }
        if (userSettings.subTrack === 'biology' && lineSci.includes('生命')) {
          return '生命'
        }
        return lineSci
      }

      return lessonName
    }
  }, [isPersonalized, userSettings])

  // 現在進行中の授業を検索（今週表示時のみリアルタイムハイライト）
  const activeLesson = useMemo(() => {
    if (selectedWeek !== 'current' || !todayKey || isAllLessonsFinishedOfToday || effectiveCurrentPeriodNum === -1) return undefined
    return displayedLessons.find(l => l.day_of_week === todayKey && l.period === effectiveCurrentPeriodNum)
  }, [selectedWeek, displayedLessons, todayKey, effectiveCurrentPeriodNum, isAllLessonsFinishedOfToday])

  return (
    <div className="h-dvh max-h-dvh flex flex-col justify-between px-3 sm:px-4 md:px-6 pt-safe pb-safe ipad-pwa-container transition-colors duration-200 bg-background text-foreground overflow-hidden box-border">
      {/* Skip to main content link for keyboard users */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 z-50 px-4 py-2 rounded-xl bg-primary text-primary-foreground font-bold text-xs shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-foreground"
      >
        メインコンテンツへスキップ
      </a>

      <TimetableHeader
        isOnline={isOnline}
        showInstallBtn={showInstallBtn}
        handleInstallClick={handleInstallClick}
        toggleDarkMode={toggleDarkMode}
        isDark={isDark}
        userSettings={userSettings}
        isPersonalized={isPersonalized}
        togglePersonalized={togglePersonalized}
        viewMode={viewMode}
        setViewMode={setViewMode}
        selectedWeek={selectedWeek}
        setSelectedWeek={setSelectedWeek}
        hasDataForNextWeek={hasDataForNextWeek}
        toast={toast}
        onOpenSettings={() => {
          setOnboardingStep(2)
          setOnboardingOpen(true)
        }}
        onOpenTerms={() => {
          setOnboardingStep(1)
          setOnboardingOpen(true)
        }}
      />

      {/* Main Content (時間割の上下に適度な余白を確保し、iPad PWAでも1画面に収容) */}
      <main id="main-content" tabIndex={-1} className="flex-1 flex flex-col min-h-0 max-w-7xl mx-auto w-full focus:outline-none my-2 sm:my-3 md:my-3.5 ipad-tight-my">
        {/* Error notification banner */}
        {error && (
          <div className="mb-2 p-2.5 rounded-xl border border-rose-500/30 bg-rose-500/10 text-rose-800 dark:text-rose-200 text-xs sm:text-sm flex items-center justify-between gap-3 animate-fade-in shadow-xs">
            <div className="flex items-center gap-2">
              <AlertCircle className="size-4 shrink-0 text-rose-600 dark:text-rose-400" />
              <span className="font-medium">{error}</span>
            </div>
            <button
              type="button"
              onClick={() => refetch(false, true)}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-rose-600 text-white font-bold text-xs hover:bg-rose-500 transition-colors shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
            >
              <RefreshCw className="size-3" />
              <span>再試行</span>
            </button>
          </div>
        )}

        {/* 翌週未登録時のインフォメーション */}
        {selectedWeek === 'next' && !hasDataForNextWeek && !loading && (
          <div className="mb-2 px-3 py-1.5 rounded-xl border border-primary/20 bg-primary/5 text-foreground text-xs sm:text-sm flex items-center justify-between gap-2 animate-fade-in shadow-xs">
            <div className="flex items-center gap-2">
              <Info className="size-4 shrink-0 text-primary" />
              <span>翌週の時間割はまだ登録されていません（基本時程を表示しています）。</span>
            </div>
            <button
              type="button"
              onClick={() => setSelectedWeek('current')}
              className="text-xs font-bold text-primary hover:underline cursor-pointer shrink-0"
            >
              今週を表示
            </button>
          </div>
        )}

        {loading ? (
          <TimetableSkeleton viewMode={viewMode} />
        ) : viewMode === 'week' ? (
          <WeeklyTimetable
            lessons={displayedLessons}
            todayKey={selectedWeek === 'current' ? todayKey : null}
            currentPeriodNum={selectedWeek === 'current' ? currentPeriodNum : -1}
            getPersonalizedLessonName={getPersonalizedLessonName}
          />
        ) : (
          <div className="w-full h-full mx-auto flex flex-col gap-3 sm:gap-3.5 min-h-0 animate-fade-in">
            {selectedWeek === 'current' && (
              <ActiveLessonPanel
                formattedDate={formattedDate}
                formattedTime={formattedTime}
                todayKey={todayKey}
                lessons={displayedLessons}
                activeLesson={activeLesson}
                currentPeriodNum={currentPeriodNum}
                isAllLessonsFinishedOfToday={isAllLessonsFinishedOfToday}
                getPersonalizedLessonName={getPersonalizedLessonName}
                activePeriodProgress={activePeriodProgress}
                remainingMinutes={remainingMinutes}
              />
            )}
            <DailyTimetable
              lessons={displayedLessons}
              todayKey={selectedWeek === 'current' ? todayKey : null}
              selectedDay={selectedDay}
              setSelectedDay={setSelectedDay}
              currentPeriodNum={selectedWeek === 'current' ? currentPeriodNum : -1}
              effectiveCurrentPeriodNum={selectedWeek === 'current' ? effectiveCurrentPeriodNum : -1}
              isAllLessonsFinishedOfToday={selectedWeek === 'current' ? isAllLessonsFinishedOfToday : true}
              getPersonalizedLessonName={getPersonalizedLessonName}
            />
          </div>
        )}
      </main>
      
      {/* Footer (時間割の下部に適度な余白を付与し、iPad PWAでも下部に見切れないよう収容) */}
      <footer className="mt-2 sm:mt-2.5 md:mt-3 text-center text-xs text-muted-foreground max-w-7xl mx-auto w-full border-t border-border/40 pt-2 sm:pt-2.5 flex flex-col sm:flex-row items-center justify-between gap-1.5 sm:gap-4 px-2 sm:px-4 pb-0.5 shrink-0 ipad-tight-mt">
        <div className="flex flex-wrap items-center justify-center sm:justify-start gap-1 sm:gap-2">
          <Link
            to="/docs"
            className="flex items-center justify-center gap-1 font-bold cursor-pointer py-0.5 px-2 sm:py-1 sm:px-2.5 rounded-lg bg-transparent hover:bg-secondary/70 transition-all text-xs sm:text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <BookOpen className="size-3.5 text-muted-foreground shrink-0" />
            <span>API</span>
          </Link>

          <Link
            to="/changelog"
            className="flex items-center justify-center gap-1 font-bold cursor-pointer py-0.5 px-2 sm:py-1 sm:px-2.5 rounded-lg bg-transparent hover:bg-secondary/70 transition-all text-xs sm:text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <History className="size-3.5 text-muted-foreground shrink-0" />
            <span>更新履歴</span>
          </Link>

          <button 
            type="button"
            onClick={() => {
              setOnboardingStep(1)
              setOnboardingOpen(true)
            }}
            className="flex items-center justify-center gap-1 font-bold cursor-pointer py-0.5 px-2 sm:py-1 sm:px-2.5 rounded-lg bg-transparent hover:bg-secondary/70 transition-all text-xs sm:text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <FileText className="size-3.5 text-muted-foreground shrink-0" />
            <span>規約</span>
          </button>

          <button 
            type="button"
            onClick={() => {
              setOnboardingStep(2)
              setOnboardingOpen(true)
            }}
            className="flex items-center justify-center gap-1 py-0.5 px-2 sm:py-1 sm:px-2.5 rounded-lg bg-blue-500/10 hover:bg-blue-500/20 text-blue-700 dark:text-blue-300 font-bold transition-all hover:opacity-90 active:scale-95 cursor-pointer border border-blue-500/20 text-xs sm:text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
          >
            <Sparkles className="size-3.5 shrink-0" />
            <span>マイ設定</span>
          </button>
        </div>
        <div className="select-none text-xs text-muted-foreground/80 flex flex-wrap items-center justify-center gap-x-2 gap-y-0.5 break-keep">
          <span className="whitespace-nowrap">
            &copy; 2026 <a href="https://skrk999.com" target="_blank" rel="noopener noreferrer" className="hover:underline hover:text-foreground font-bold transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary rounded">sakurakun999 &middot; skrk999.com</a>
          </span>
          <span className="text-muted-foreground/40 hidden sm:inline">&middot;</span>
          <span className="whitespace-nowrap font-medium">OpenTimetable</span>
          <span className="whitespace-nowrap text-muted-foreground/60">(オープンソース)</span>
        </div>
      </footer>

      {/* PWA Install Prompt */}
      <PWAInstallPrompt
        deferredPrompt={deferredPrompt}
        onInstall={handleInstallClick}
      />

      {/* Onboarding Wizard / Terms Modal */}
      <OnboardingModal
        isOpen={onboardingOpen}
        onClose={() => setOnboardingOpen(false)}
        onSave={handleSaveSettings}
        currentSettings={userSettings}
        initialStep={onboardingStep}
      />
    </div>
  )
}

