import { useState, useEffect, useMemo, useCallback, lazy, Suspense } from 'react';
import { AlertCircle, RefreshCw, Info } from 'lucide-react';
import { usePublicLessons } from '../hooks/usePublicLessons';
import { useDarkMode } from '../hooks/useDarkMode';
import { useToast } from '../hooks/useToast';
import { DayOfWeek, WeekType, DEFAULT_LESSONS } from '../types/database';
import {
  getActiveSchoolDay,
  getJSTDateString,
  getDefaultWeekType,
  isWeekendShift,
  hasSaturdayLessons,
  hasUnpromotedPastNextLessons,
  getWeekDates,
} from '../lib/dateUtils';
import { safeStorageGet, safeStorageSet } from '../lib/storage';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { useCurrentMinute, useTimetableTime } from '../hooks/useTimetableTime';
import { SITE_CONFIG } from '../config/site';
import { AppFooter } from './ui/AppFooter';
import { TimetableHeader } from './view/TimetableHeader';
import { TimetableSkeleton } from './view/TimetableSkeleton';
import { WeeklyTimetable } from './view/WeeklyTimetable';
import { DailyTimetable } from './view/DailyTimetable';
import { ActiveLessonPanel } from './view/ActiveLessonPanel';

const PWAInstallPrompt = lazy(() =>
  import('./ui/PWAInstallPrompt').then((m) => ({ default: m.PWAInstallPrompt })),
);

export function ViewScreen() {
  const { lessons, nextLessons, hasDataForNextWeek, isDemo, loading, error, refetch } =
    usePublicLessons();
  const { isDark, toggleDarkMode } = useDarkMode();
  const { toast } = useToast();

  const [selectedWeek, setSelectedWeek] = useState<WeekType>(() => {
    const params = new URLSearchParams(window.location.search);
    const weekParam = params.get('week');
    if (weekParam === 'current' || weekParam === 'next') return weekParam;

    const todayStr = getJSTDateString(new Date());
    const savedDate = safeStorageGet('opentimetable-selected-week-date');
    const saved = safeStorageGet('opentimetable-selected-week');

    if (savedDate === todayStr && (saved === 'current' || saved === 'next')) {
      return saved;
    }

    return getDefaultWeekType();
  });

  useEffect(() => {
    const todayStr = getJSTDateString(new Date());
    safeStorageSet('opentimetable-selected-week', selectedWeek);
    safeStorageSet('opentimetable-selected-week-date', todayStr);
  }, [selectedWeek]);

  const [viewMode, setViewMode] = useState<'week' | 'day'>(() => {
    const params = new URLSearchParams(window.location.search);
    const viewParam = params.get('view') || params.get('mode');
    if (viewParam === 'week' || viewParam === 'day') return viewParam;
    const saved = safeStorageGet('opentimetable-view-mode');
    return saved === 'week' || saved === 'day' ? saved : 'week';
  });

  useEffect(() => {
    safeStorageSet('opentimetable-view-mode', viewMode);
  }, [viewMode]);

  const [isOnline, setIsOnline] = useState(navigator.onLine);

  useEffect(() => {
    document.documentElement.classList.add('timetable-screen-active');
    return () => {
      document.documentElement.classList.remove('timetable-screen-active');
    };
  }, []);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const { showInstallBtn, handleInstallClick, deferredPrompt } = usePWAInstall();

  const currentTime = useCurrentMinute();
  const hasCurrentSaturdayLessons = useMemo(() => hasSaturdayLessons(lessons), [lessons]);
  const isWeekendNow = isWeekendShift(currentTime, hasCurrentSaturdayLessons);
  const currentDateKey = getJSTDateString(currentTime);

  const isShowingNextWeekInCurrent = useMemo(() => {
    return (
      selectedWeek === 'current' && isWeekendNow && hasDataForNextWeek && nextLessons.length > 0
    );
  }, [selectedWeek, isWeekendNow, hasDataForNextWeek, nextLessons]);

  const isShowingUnpromotedNextWeek = useMemo(() => {
    return (
      selectedWeek === 'current' &&
      !isWeekendNow &&
      hasDataForNextWeek &&
      hasUnpromotedPastNextLessons(nextLessons, currentTime)
    );
  }, [selectedWeek, isWeekendNow, hasDataForNextWeek, nextLessons, currentTime]);

  const weekDates = useMemo(() => {
    return getWeekDates(selectedWeek, isShowingNextWeekInCurrent, currentTime);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedWeek, isShowingNextWeekInCurrent, currentDateKey]);

  const displayedLessons = useMemo(() => {
    if (selectedWeek === 'next') {
      if (nextLessons.length > 0) return nextLessons;
      return DEFAULT_LESSONS.filter((l) => !weekDates[l.day_of_week]?.isHoliday);
    }

    if ((isShowingNextWeekInCurrent || isShowingUnpromotedNextWeek) && nextLessons.length > 0) {
      return nextLessons;
    }

    return lessons;
  }, [
    selectedWeek,
    lessons,
    nextLessons,
    isShowingNextWeekInCurrent,
    isShowingUnpromotedNextWeek,
    weekDates,
  ]);

  const hasSaturdayInDisplayedWeek = useMemo(() => {
    return displayedLessons.some(
      (l) =>
        l.day_of_week === 'sat' &&
        l.period >= 0 &&
        l.period <= SITE_CONFIG.schedule.maxPeriods &&
        Boolean(l.lesson_name?.trim()),
    );
  }, [displayedLessons]);

  const {
    todayKey,
    currentPeriodNum,
    effectiveCurrentPeriodNum,
    isAllLessonsFinishedOfToday,
    formattedTime,
    formattedDate,
    activePeriodProgress,
    remainingMinutes,
    activeLessonRange,
    nextLessonInfo,
    currentDateStr,
  } = useTimetableTime(
    displayedLessons,
    isShowingNextWeekInCurrent ? null : undefined,
    currentTime,
  );

  const [selectedDay, setSelectedDay] = useState<DayOfWeek>(() => {
    const savedDay = safeStorageGet('opentimetable-selected-day');
    const savedDate = safeStorageGet('opentimetable-selected-day-date');
    const nowStr = getJSTDateString(new Date());
    if (savedDay && savedDate === nowStr) {
      return savedDay as DayOfWeek;
    }
    return getActiveSchoolDay(new Date(), hasSaturdayInDisplayedWeek);
  });

  const effectiveSelectedDay: DayOfWeek =
    selectedDay === 'sat' && !hasSaturdayInDisplayedWeek ? 'mon' : selectedDay;

  useEffect(() => {
    safeStorageSet('opentimetable-selected-day', effectiveSelectedDay);
    safeStorageSet('opentimetable-selected-day-date', currentDateStr);
  }, [effectiveSelectedDay, currentDateStr]);

  const handleRefresh = useCallback(async () => {
    const result = await refetch(true);
    if (result.ok) {
      toast('最新の時間割を読み込みました', 'success');
    } else {
      toast(result.error || '時間割の読み込みに失敗しました', 'error');
    }
  }, [refetch, toast]);

  const activeLesson = useMemo(() => {
    if (!todayKey || effectiveCurrentPeriodNum === -1) return undefined;
    return displayedLessons.find(
      (l) =>
        l.day_of_week === todayKey &&
        l.period === effectiveCurrentPeriodNum &&
        Boolean(l.lesson_name?.trim()),
    );
  }, [displayedLessons, todayKey, effectiveCurrentPeriodNum]);

  return (
    <div className="h-[100dvh] max-h-[100dvh] overflow-hidden bg-background text-foreground px-2.5 sm:px-4 md:px-6 pt-safe pb-safe pl-safe pr-safe flex flex-col ipad-pwa-container">
      <TimetableHeader
        isOnline={isOnline}
        isDemo={isDemo}
        showInstallBtn={showInstallBtn}
        handleInstallClick={handleInstallClick}
        toggleDarkMode={toggleDarkMode}
        isDark={isDark}
        viewMode={viewMode}
        setViewMode={setViewMode}
        selectedWeek={selectedWeek}
        setSelectedWeek={setSelectedWeek}
        hasDataForNextWeek={hasDataForNextWeek}
        isShowingNextWeekInCurrent={isShowingNextWeekInCurrent}
        onRefresh={handleRefresh}
      />

      {error && (
        <div
          role="alert"
          className="max-w-7xl mx-auto w-full mb-2 px-3 py-2 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-800 dark:text-amber-200 text-xs sm:text-sm flex items-center justify-between gap-2 shrink-0"
        >
          <div className="flex items-center gap-2 min-w-0">
            <AlertCircle className="size-4 shrink-0" aria-hidden="true" />
            <span className="truncate">{error}</span>
          </div>
          <button
            type="button"
            onClick={() => void handleRefresh()}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 font-bold shrink-0 cursor-pointer"
          >
            <RefreshCw className="size-3.5" aria-hidden="true" />
            <span>再試行</span>
          </button>
        </div>
      )}

      {selectedWeek === 'next' && !hasDataForNextWeek && !loading && (
        <div className="max-w-7xl mx-auto w-full mb-2 px-3 py-1.5 rounded-xl bg-secondary/60 border border-border text-muted-foreground text-xs flex items-center gap-2 shrink-0">
          <Info className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
          <span>翌週の個別予定はまだ登録されていないため、標準時間割を表示しています。</span>
        </div>
      )}

      <main className="max-w-7xl mx-auto w-full flex-1 min-h-0 flex flex-col gap-2 sm:gap-2.5 md:gap-3 ipad-tight-gap">
        {loading ? (
          <TimetableSkeleton viewMode={viewMode} />
        ) : viewMode === 'week' ? (
          <WeeklyTimetable
            lessons={displayedLessons}
            todayKey={todayKey}
            currentPeriodNum={effectiveCurrentPeriodNum}
            weekDates={weekDates}
            hasSaturday={hasSaturdayInDisplayedWeek}
          />
        ) : (
          <div className="flex-1 min-h-0 flex flex-col gap-2 sm:gap-2.5 md:gap-3 ipad-tight-gap">
            <ActiveLessonPanel
              formattedDate={formattedDate}
              formattedTime={formattedTime}
              todayKey={todayKey}
              lessons={displayedLessons}
              activeLesson={activeLesson}
              currentPeriodNum={currentPeriodNum}
              isAllLessonsFinishedOfToday={isAllLessonsFinishedOfToday}
              activePeriodProgress={activePeriodProgress}
              remainingMinutes={remainingMinutes}
              activeLessonRange={activeLessonRange}
              nextLessonInfo={nextLessonInfo}
            />
            <DailyTimetable
              lessons={displayedLessons}
              todayKey={todayKey}
              selectedDay={effectiveSelectedDay}
              setSelectedDay={setSelectedDay}
              effectiveCurrentPeriodNum={effectiveCurrentPeriodNum}
              isAllLessonsFinishedOfToday={isAllLessonsFinishedOfToday}
              nextLessonStartPeriod={nextLessonInfo?.startPeriod ?? null}
              weekDates={weekDates}
              hasSaturday={hasSaturdayInDisplayedWeek}
            />
          </div>
        )}
      </main>

      <AppFooter className="ipad-tight-mt" />

      <Suspense fallback={null}>
        <PWAInstallPrompt
          deferredPrompt={deferredPrompt}
          onInstallClick={handleInstallClick}
        />
      </Suspense>
    </div>
  );
}
