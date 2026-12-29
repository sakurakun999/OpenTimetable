import { useCallback, useMemo, useState } from 'react';
import {
  DayOfWeek,
  Lesson,
  DAYS_LIST,
  DAYS_OF_WEEK_JP,
  WeekType,
  STANDARD_PERIODS_50,
  getScheduleInfoForDay,
  getPeriodsForDay,
  getLastPeriodNumForDay,
} from '../../types/database';
import { SITE_CONFIG } from '../../config/site';
import { getActiveSchoolDay, getWeekDates } from '../../lib/dateUtils';
import { getLessonColorClass } from '../../lib/utils';
import {
  ArrowLeft,
  ArrowRight,
  CalendarCheck,
  Check,
  CheckSquare,
  Clock,
  Info,
  LayoutGrid,
  List,
  LogOut,
  Moon,
  Sun,
  X,
} from 'lucide-react';
import { SmartLessonName } from '../ui/SmartLessonName';
import { AppFooter } from '../ui/AppFooter';
import { AdminOverflowMenu } from './AdminOverflowMenu';
import { AdminDailyEditor } from './AdminDailyEditor';
import { useDragCellSelection } from '../../hooks/useDragCellSelection';

interface AdminTimetableEditorProps {
  lessons: Lesson[];
  lessonsLoading: boolean;
  adminWeek: WeekType;
  setAdminWeek: (val: WeekType) => void;
  hasDataForNextWeek: boolean;
  handleRolloverWeek: () => void;
  handleCopyCurrentToNext: () => void;
  isSelectMode: boolean;
  setIsSelectMode: (val: boolean) => void;
  selectedCellKeys: string[];
  setSelectedCellKeys: React.Dispatch<React.SetStateAction<string[]>>;
  setBulkEditMode: (val: boolean) => void;
  setLessonNameInput: (val: string) => void;
  setIsModalOpen: (val: boolean) => void;
  handleBulkDelete: () => void;
  handleDayHeaderClick: (day: DayOfWeek) => void;
  handleCellClick: (day: DayOfWeek, period: number, currentLesson?: Lesson) => void;
  handleReset: () => void;
  onExportJson: () => void;
  onImportJsonClick: () => void;
  onLogout: () => void;
  onGoBack: () => void;
  isDark: boolean;
  toggleDarkMode: () => void;
  toast: (message: string, type: 'success' | 'error' | 'info') => void;
}

export function AdminTimetableEditor({
  lessons,
  lessonsLoading,
  adminWeek,
  setAdminWeek,
  hasDataForNextWeek,
  handleRolloverWeek,
  handleCopyCurrentToNext,
  isSelectMode,
  setIsSelectMode,
  selectedCellKeys,
  setSelectedCellKeys,
  setBulkEditMode,
  setLessonNameInput,
  setIsModalOpen,
  handleBulkDelete,
  handleDayHeaderClick,
  handleCellClick,
  handleReset,
  onExportJson,
  onImportJsonClick,
  onLogout,
  onGoBack,
  isDark,
  toggleDarkMode,
  toast,
}: AdminTimetableEditorProps) {
  const maxPeriods = SITE_CONFIG.schedule.maxPeriods;

  const hasSaturdayData = useMemo(
    () =>
      lessons.some(
        (l) =>
          l.day_of_week === 'sat' &&
          l.period >= 0 &&
          l.period <= maxPeriods &&
          Boolean(l.lesson_name?.trim()),
      ),
    [lessons, maxPeriods],
  );
  const [manualSaturdayToggle, setManualSaturdayToggle] = useState<boolean | null>(null);
  const showSaturday = hasSaturdayData || Boolean(manualSaturdayToggle);

  const [mobileViewMode, setMobileViewMode] = useState<'day' | 'grid'>('day');
  const [selectedDay, setSelectedDay] = useState<DayOfWeek>(() =>
    getActiveSchoolDay(new Date(), hasSaturdayData),
  );

  const visibleDays = useMemo<DayOfWeek[]>(
    () => (showSaturday ? [...DAYS_LIST, 'sat'] : DAYS_LIST),
    [showSaturday],
  );

  const getGridRangeKeys = useCallback(
    (startKey: string, endKey: string): string[] => {
      const [startDay, startPeriodStr] = startKey.split('-');
      const [endDay, endPeriodStr] = endKey.split('-');
      const startDayIdx = visibleDays.indexOf(startDay as DayOfWeek);
      const endDayIdx = visibleDays.indexOf(endDay as DayOfWeek);
      const startPeriod = Number(startPeriodStr);
      const endPeriod = Number(endPeriodStr);
      if (
        startDayIdx === -1 ||
        endDayIdx === -1 ||
        Number.isNaN(startPeriod) ||
        Number.isNaN(endPeriod)
      ) {
        return [startKey];
      }
      const minDay = Math.min(startDayIdx, endDayIdx);
      const maxDay = Math.max(startDayIdx, endDayIdx);
      const minP = Math.min(startPeriod, endPeriod);
      const maxP = Math.max(startPeriod, endPeriod);
      const keys: string[] = [];
      for (let d = minDay; d <= maxDay; d++) {
        for (let p = minP; p <= maxP; p++) {
          keys.push(`${visibleDays[d]}-${p}`);
        }
      }
      return keys;
    },
    [visibleDays],
  );

  const {
    handleCellPointerDown: handleGridPointerDown,
    shouldSuppressClick: shouldSuppressGridClick,
  } = useDragCellSelection({
    enabled: isSelectMode,
    selectedKeys: selectedCellKeys,
    onChangeSelectedKeys: setSelectedCellKeys,
    getRangeKeys: getGridRangeKeys,
  });

  const lessonMap = useMemo(() => {
    const map = new Map<string, Lesson>();
    for (const l of lessons) {
      if (l.period >= 1 && l.period <= maxPeriods) {
        map.set(`${l.day_of_week}-${l.period}`, l);
      }
    }
    return map;
  }, [lessons, maxPeriods]);

  const dayScheduleMap = useMemo(() => {
    const map = {} as Record<
      DayOfWeek,
      {
        periods: ReturnType<typeof getPeriodsForDay>;
        scheduleInfo: ReturnType<typeof getScheduleInfoForDay>;
        lastPeriodNum: number;
      }
    >;
    visibleDays.forEach((day) => {
      map[day] = {
        periods: getPeriodsForDay(day, lessons),
        scheduleInfo: getScheduleInfoForDay(day, lessons),
        lastPeriodNum: getLastPeriodNumForDay(day, lessons),
      };
    });
    return map;
  }, [visibleDays, lessons]);

  const selectedKeySet = useMemo(() => new Set(selectedCellKeys), [selectedCellKeys]);
  const weekDates = useMemo(() => getWeekDates(adminWeek), [adminWeek]);

  return (
    <div className="min-h-dvh bg-background text-foreground flex flex-col transition-colors duration-200">
      <header className="sticky top-0 z-30 w-full border-t-2 border-t-rose-500 border-b border-border bg-background/95 backdrop-blur-md pt-safe">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 h-14 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
            <button
              type="button"
              onClick={onGoBack}
              aria-label="閲覧画面へ"
              className="inline-flex items-center justify-center gap-1.5 size-9 sm:w-auto sm:px-2.5 rounded-xl border border-border bg-secondary/60 hover:bg-secondary text-muted-foreground hover:text-foreground text-sm font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <ArrowLeft className="size-4 shrink-0" />
              <span className="hidden sm:inline">閲覧画面へ</span>
            </button>

            <span aria-hidden="true" className="hidden sm:block h-5 w-px bg-border shrink-0" />

            <img
              src="/favicon.svg"
              alt=""
              aria-hidden="true"
              width="24"
              height="24"
              className="size-6 object-contain shrink-0"
            />
            <h1 className="text-sm sm:text-base md:text-lg font-black tracking-tight text-foreground whitespace-nowrap truncate">
              <span className="sm:hidden">管理パネル</span>
              <span className="hidden sm:inline">{SITE_CONFIG.siteName} 管理パネル</span>
            </h1>

            <span
              className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-rose-500/10 border border-rose-500/25 text-rose-700 dark:text-rose-300 text-xs font-bold whitespace-nowrap shrink-0 select-none"
              title="変更内容は公開時間割へ即座に同期されます"
            >
              <span aria-hidden="true" className="size-1.5 rounded-full bg-rose-500 shrink-0" />
              <span>即時同期</span>
            </span>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleDarkMode}
              className="size-9 rounded-xl bg-secondary hover:bg-secondary/80 border border-border text-foreground transition-colors flex items-center justify-center shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              title={isDark ? 'ライトモードに切り替え' : 'ダークモードに切り替え'}
              aria-label={isDark ? 'ライトモードに切り替え' : 'ダークモードに切り替え'}
            >
              {isDark ? (
                <Sun className="size-4 text-amber-400" />
              ) : (
                <Moon className="size-4 text-blue-600" />
              )}
            </button>

            <button
              type="button"
              onClick={onLogout}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 h-9 rounded-xl border border-border bg-background hover:bg-rose-500/10 hover:text-rose-600 dark:hover:text-rose-400 hover:border-rose-500/30 text-sm font-bold text-muted-foreground transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
            >
              <LogOut className="size-4 shrink-0" />
              <span>ログアウト</span>
            </button>
          </div>
        </div>
      </header>

      <div
        className={`flex-1 flex flex-col px-3 sm:px-6 pt-3 sm:pt-5 max-w-7xl mx-auto w-full ${
          isSelectMode ? 'pb-24' : 'pb-safe'
        }`}
      >
        <div className="mb-3 sm:mb-4 flex flex-col md:flex-row md:items-center justify-between gap-2 sm:gap-3">
          <div className="flex items-center justify-between md:justify-start gap-2">
            <div
              role="group"
              aria-label="編集する週の切り替え"
              className="inline-flex items-center p-1 rounded-xl bg-secondary border border-border flex-1 md:flex-initial"
            >
              <button
                type="button"
                onClick={() => {
                  setAdminWeek('current');
                  setSelectedCellKeys([]);
                }}
                aria-pressed={adminWeek === 'current'}
                className={`flex-1 md:flex-initial px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-bold whitespace-nowrap transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                  adminWeek === 'current'
                    ? 'bg-background text-foreground shadow-xs'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                今週
              </button>
              <button
                type="button"
                onClick={() => {
                  setAdminWeek('next');
                  setSelectedCellKeys([]);
                }}
                aria-pressed={adminWeek === 'next'}
                className={`flex-1 md:flex-initial inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-bold whitespace-nowrap transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                  adminWeek === 'next'
                    ? 'bg-background text-foreground shadow-xs'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                <span>翌週</span>
                {hasDataForNextWeek && (
                  <span
                    className="inline-block size-1.5 rounded-full bg-emerald-500 shrink-0"
                    title="翌週データ登録済み"
                  />
                )}
              </button>
            </div>

            <div
              role="group"
              aria-label="表示形式の切り替え"
              className="md:hidden inline-flex items-center p-1 rounded-xl bg-secondary border border-border shrink-0"
            >
              <button
                type="button"
                onClick={() => setMobileViewMode('day')}
                aria-pressed={mobileViewMode === 'day'}
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                  mobileViewMode === 'day'
                    ? 'bg-background text-foreground shadow-xs'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                <List className="size-3.5 shrink-0" />
                <span>日別</span>
              </button>
              <button
                type="button"
                onClick={() => setMobileViewMode('grid')}
                aria-pressed={mobileViewMode === 'grid'}
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                  mobileViewMode === 'grid'
                    ? 'bg-background text-foreground shadow-xs'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                <LayoutGrid className="size-3.5 shrink-0" />
                <span>週間表</span>
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setIsSelectMode(!isSelectMode);
                setSelectedCellKeys([]);
              }}
              aria-pressed={isSelectMode}
              className={`flex-1 md:flex-initial inline-flex items-center justify-center gap-1.5 px-3.5 min-h-[38px] rounded-xl border text-xs sm:text-sm font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                isSelectMode
                  ? 'bg-primary border-primary text-primary-foreground hover:bg-primary/90 shadow-xs'
                  : 'bg-secondary border-border text-foreground hover:bg-secondary/80'
              }`}
            >
              <CheckSquare className="size-4 shrink-0" />
              <span>{isSelectMode ? '選択を終了' : '複数選択'}</span>
            </button>

            <AdminOverflowMenu
              adminWeek={adminWeek}
              hasDataForNextWeek={hasDataForNextWeek}
              hasSaturdayData={hasSaturdayData}
              showSaturday={showSaturday}
              onToggleSaturday={() => setManualSaturdayToggle(!showSaturday)}
              onCopyCurrentToNext={handleCopyCurrentToNext}
              onRolloverWeek={handleRolloverWeek}
              onExportJson={onExportJson}
              onImportJsonClick={onImportJsonClick}
              onReset={handleReset}
              onLogout={onLogout}
            />
          </div>
        </div>

        {adminWeek === 'next' &&
          !lessonsLoading &&
          (hasDataForNextWeek ? (
            <div className="mb-3 sm:mb-4 px-3 py-2 rounded-xl border border-emerald-500/25 bg-emerald-500/[0.06] flex items-center justify-between gap-2 animate-fade-in">
              <div className="flex items-center gap-2 min-w-0">
                <span aria-hidden="true" className="size-2 rounded-full bg-emerald-500 shrink-0" />
                <span className="text-xs sm:text-sm font-bold text-emerald-700 dark:text-emerald-300 whitespace-nowrap">
                  翌週データ登録済み
                </span>
              </div>
              <button
                type="button"
                onClick={handleRolloverWeek}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs sm:text-sm font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
              >
                <CalendarCheck className="size-3.5 shrink-0" />
                <span className="sm:hidden">今週へ反映</span>
                <span className="hidden sm:inline-flex items-center gap-1">
                  <span>翌週</span>
                  <ArrowRight className="size-3.5 shrink-0" aria-hidden="true" />
                  <span>今週へ反映</span>
                </span>
              </button>
            </div>
          ) : (
            <div className="mb-3 sm:mb-4 p-3 rounded-xl border border-primary/25 bg-primary/5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 animate-fade-in">
              <div className="flex items-start sm:items-center gap-2 text-xs sm:text-sm text-foreground">
                <Info className="size-4 text-primary shrink-0 mt-0.5 sm:mt-0" />
                <span>翌週データは未登録です。先にベースを作成してから編集してください。</span>
              </div>
              <div className="grid grid-cols-2 sm:flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleCopyCurrentToNext}
                  className="px-3 py-2 sm:py-1.5 rounded-lg bg-primary text-primary-foreground text-xs font-bold hover:bg-primary/90 transition-colors cursor-pointer whitespace-nowrap text-center"
                >
                  今週を複製
                </button>
                <button
                  type="button"
                  onClick={handleReset}
                  className="px-3 py-2 sm:py-1.5 rounded-lg bg-background border border-border text-foreground text-xs font-bold hover:bg-secondary/80 transition-colors cursor-pointer whitespace-nowrap text-center"
                >
                  基本時間割をセット
                </button>
              </div>
            </div>
          ))}

        <main className="flex-1 flex flex-col">
          {lessonsLoading ? (
            <div
              className="flex items-center justify-center py-28 text-muted-foreground select-none"
              role="status"
              aria-live="polite"
            >
              <span className="text-sm font-medium tracking-wider text-muted-foreground/80 animate-pulse">
                読み込み中…
              </span>
            </div>
          ) : (
            <>
              {mobileViewMode === 'day' && (
                <AdminDailyEditor
                  visibleDays={visibleDays}
                  selectedDay={selectedDay}
                  onSelectDay={setSelectedDay}
                  weekDates={weekDates}
                  lessonMap={lessonMap}
                  dayScheduleMap={dayScheduleMap}
                  isSelectMode={isSelectMode}
                  selectedCellKeys={selectedCellKeys}
                  selectedKeySet={selectedKeySet}
                  onChangeSelectedKeys={setSelectedCellKeys}
                  onCellClick={handleCellClick}
                  onDayHeaderClick={handleDayHeaderClick}
                />
              )}

              <div className={mobileViewMode === 'day' ? 'hidden md:block' : 'block'}>
                <div className="md:hidden mb-1.5 px-1 flex items-center justify-between text-xs text-muted-foreground select-none">
                  <span>左右にスクロールして全曜日を編集</span>
                  <span className="font-mono">時限列固定</span>
                </div>

                <div
                  role="table"
                  aria-label="管理者時間割エディタ"
                  className="w-full overflow-x-auto rounded-2xl border border-border bg-card shadow-xs touch-pan-x"
                >
                  <div
                    className={
                      showSaturday
                        ? 'min-w-[820px] sm:min-w-[880px]'
                        : 'min-w-[700px] sm:min-w-[750px]'
                    }
                  >
                    <div
                      role="row"
                      style={{
                        gridTemplateColumns: `76px repeat(${visibleDays.length}, minmax(0, 1fr))`,
                      }}
                      className="grid border-b border-border bg-secondary/40 text-center font-bold text-xs md:text-sm text-foreground py-2"
                    >
                      <div
                        role="columnheader"
                        className="sticky left-0 z-30 bg-background/95 dark:bg-card/95 backdrop-blur-md text-muted-foreground font-bold tracking-wider flex items-center justify-center border-r border-border shadow-[2px_0_4px_-1px_rgba(0,0,0,0.06)] dark:shadow-[2px_0_4px_-1px_rgba(0,0,0,0.25)] select-none"
                      >
                        時限
                      </div>

                      {visibleDays.map((day) => {
                        const scheduleInfo = dayScheduleMap[day]?.scheduleInfo;
                        const badgeLabel = scheduleInfo?.badgeLabel ?? null;
                        const dateInfo = weekDates[day];
                        return (
                          <div
                            key={day}
                            role="columnheader"
                            className="w-full h-full flex items-center justify-center px-1"
                          >
                            <button
                              type="button"
                              onClick={() => handleDayHeaderClick(day)}
                              className="group text-foreground hover:bg-secondary/80 rounded-lg py-1.5 px-2 transition-colors flex items-center justify-center gap-1 font-bold w-full h-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer min-h-[36px] whitespace-nowrap"
                              title={
                                dateInfo?.holidayName
                                  ? `${dateInfo.holidayName}（クリックして時程を設定）`
                                  : 'クリックして曜日ごとの時程を設定'
                              }
                            >
                              <span>{DAYS_OF_WEEK_JP[day]}</span>
                              {dateInfo && (
                                <span
                                  className={`text-xs font-mono tabular-nums font-semibold ${
                                    dateInfo.isHoliday
                                      ? 'text-rose-600 dark:text-rose-400'
                                      : 'text-muted-foreground'
                                  }`}
                                >
                                  {dateInfo.label}
                                </span>
                              )}
                              {badgeLabel && (
                                <span className="text-xs text-rose-600 dark:text-rose-400 font-bold tabular-nums">
                                  ({badgeLabel})
                                </span>
                              )}
                              <Clock
                                className="size-3 text-muted-foreground/60 group-hover:text-foreground transition-colors shrink-0 ml-0.5"
                                aria-hidden="true"
                              />
                            </button>
                          </div>
                        );
                      })}
                    </div>

                    <div className="divide-y divide-border/60">
                      {STANDARD_PERIODS_50.map((p) => (
                        <div
                          key={p.num}
                          role="row"
                          style={{
                            gridTemplateColumns: `76px repeat(${visibleDays.length}, minmax(0, 1fr))`,
                          }}
                          className="grid items-stretch min-h-[64px] md:min-h-[75px]"
                        >
                          <div
                            role="rowheader"
                            className="sticky left-0 z-20 flex flex-col justify-center items-center text-center border-r border-border bg-background/95 dark:bg-card/95 backdrop-blur-md py-2 shadow-[2px_0_4px_-1px_rgba(0,0,0,0.06)] dark:shadow-[2px_0_4px_-1px_rgba(0,0,0,0.25)] select-none"
                          >
                            <span className="text-lg sm:text-xl font-bold font-mono tabular-nums text-foreground">
                              {p.num}
                            </span>
                            <span className="text-xs text-muted-foreground font-mono tabular-nums mt-0.5 sm:mt-1 font-semibold">
                              {p.start}
                            </span>
                            <span className="text-xs text-muted-foreground font-mono tabular-nums font-semibold">
                              {p.end}
                            </span>
                          </div>

                          {visibleDays.map((day) => {
                            const cellKey = `${day}-${p.num}`;
                            const lesson = lessonMap.get(cellKey);
                            const colorClass = lesson ? getLessonColorClass(lesson.lesson_name) : '';
                            const isSelected = selectedKeySet.has(cellKey);
                            const hasAnySelection = isSelectMode && selectedCellKeys.length > 0;
                            const hoverClass = isSelectMode
                              ? 'hover:bg-primary/[0.07] dark:hover:bg-primary/[0.14]'
                              : 'hover:bg-secondary/60';
                            const selectionStyle = isSelected
                              ? 'ring-2 ring-inset ring-primary bg-primary/[0.12] dark:bg-primary/[0.24] z-10'
                              : hasAnySelection
                                ? 'opacity-80 hover:opacity-100'
                                : '';

                            const dayJp = DAYS_OF_WEEK_JP[day];
                            const actionJp = isSelectMode
                              ? isSelected
                                ? '選択解除'
                                : '選択'
                              : lesson
                                ? '編集'
                                : '追加';
                            const lessonNameJp = lesson ? lesson.lesson_name : '空き';
                            const ariaLabel = `${dayJp}${p.num}限: ${lessonNameJp} (${actionJp}するにはクリック)`;

                            const dayData = dayScheduleMap[day];
                            const currentPeriodInfo = dayData?.periods.find((dp) => dp.num === p.num);
                            const isNonStandard = dayData?.scheduleInfo.type !== 'standard';

                            return (
                              <div key={cellKey} role="cell" className="contents">
                                <button
                                  type="button"
                                  data-cell-key={cellKey}
                                  onPointerDown={(e) => {
                                    if (e.pointerType === 'mouse') {
                                      handleGridPointerDown(e, cellKey);
                                    }
                                  }}
                                  onClick={() => {
                                    if (isSelectMode && shouldSuppressGridClick()) return;
                                    handleCellClick(day, p.num, lesson);
                                  }}
                                  aria-label={ariaLabel}
                                  aria-pressed={isSelectMode ? isSelected : undefined}
                                  className={`p-2 sm:p-3 flex flex-col justify-center items-center text-center transition-all duration-150 border-r last:border-r-0 border-border/40 w-full h-full relative group focus-visible:outline-none focus-visible:z-20 cursor-pointer min-h-[64px] focus-visible:shadow-[inset_0_0_0_2px_hsl(var(--primary))] ${
                                    isSelectMode ? 'touch-pan-y select-none' : ''
                                  } ${hoverClass} ${
                                    lesson ? colorClass : 'bg-transparent'
                                  } ${selectionStyle}`}
                                >
                                  {isSelectMode && (
                                    <span
                                      aria-hidden="true"
                                      className={`absolute top-1.5 right-1.5 size-4 sm:size-[18px] rounded-[5px] border flex items-center justify-center transition-all duration-150 z-20 ${
                                        isSelected
                                          ? 'bg-primary border-primary text-primary-foreground shadow-xs scale-100'
                                          : 'border-foreground/25 dark:border-foreground/30 bg-background/70 group-hover:border-primary/60'
                                      }`}
                                    >
                                      {isSelected && <Check className="size-3 stroke-[3]" />}
                                    </span>
                                  )}
                                  {isNonStandard &&
                                    currentPeriodInfo &&
                                    p.num <= (dayData?.lastPeriodNum ?? 0) && (
                                      <span className="text-xs font-mono tabular-nums opacity-85 leading-none mb-1 font-semibold select-none tracking-tight">
                                        {currentPeriodInfo.start}-{currentPeriodInfo.end}
                                      </span>
                                    )}
                                  {lesson ? (
                                    <div className="flex flex-col items-center justify-center w-full">
                                      <SmartLessonName
                                        name={lesson.lesson_name}
                                        context="admin"
                                        containerClassName="my-0"
                                      />
                                      {!isSelectMode && (
                                        <span className="text-xs font-mono text-muted-foreground/80 mt-1 block opacity-0 group-hover:opacity-100 transition-opacity font-medium">
                                          編集
                                        </span>
                                      )}
                                    </div>
                                  ) : (
                                    <span
                                      className={`text-xs font-medium select-none transition-colors ${
                                        isSelectMode
                                          ? isSelected
                                            ? 'text-primary dark:text-blue-300 font-bold'
                                            : 'text-muted-foreground/55 group-hover:text-primary/80'
                                          : 'text-muted-foreground/60 group-hover:text-foreground/80'
                                      }`}
                                    >
                                      {isSelectMode
                                        ? isSelected
                                          ? '選択中'
                                          : '+ 選択'
                                        : '+ 追加'}
                                    </span>
                                  )}
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}
        </main>
      </div>

      {isSelectMode && (
        <div className="fixed bottom-0 inset-x-0 z-40 px-3 pb-safe pointer-events-none">
          <div
            role="region"
            aria-label="複数選択アクション"
            className="pointer-events-auto max-w-2xl mx-auto mb-3 rounded-2xl border border-primary/30 bg-card/95 backdrop-blur-md shadow-xl px-3 py-2.5 sm:px-4 flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 animate-slide-up"
          >
            <div className="flex items-center gap-2 min-w-0">
              <span aria-hidden="true" className="size-2 rounded-full bg-primary shrink-0" />
              <span className="text-xs sm:text-sm font-bold text-foreground whitespace-nowrap">
                <span className="font-mono tabular-nums font-black text-primary dark:text-blue-400 mr-0.5">
                  {selectedCellKeys.length}
                </span>
                件選択中
              </span>
              {selectedCellKeys.length === 0 ? (
                <span className="text-xs text-muted-foreground truncate">
                  タップ・ドラッグで範囲選択
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => setSelectedCellKeys([])}
                  className="text-xs font-semibold text-muted-foreground hover:text-foreground underline-offset-2 hover:underline px-1.5 py-0.5 rounded cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  クリア
                </button>
              )}
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2 w-full sm:w-auto justify-end">
              <button
                type="button"
                onClick={() => {
                  if (selectedCellKeys.length === 0) {
                    toast('コマを選択してください', 'error');
                    return;
                  }
                  setBulkEditMode(true);
                  setLessonNameInput('');
                  setIsModalOpen(true);
                }}
                disabled={selectedCellKeys.length === 0}
                className="flex-1 sm:flex-initial px-3 py-2 sm:py-1.5 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-xs sm:text-sm disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                一括編集
              </button>
              <button
                type="button"
                onClick={handleBulkDelete}
                disabled={selectedCellKeys.length === 0}
                className="flex-1 sm:flex-initial px-3 py-2 sm:py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs sm:text-sm disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
              >
                一括削除
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsSelectMode(false);
                  setSelectedCellKeys([]);
                }}
                aria-label="複数選択を終了"
                className="inline-flex items-center justify-center gap-1 px-2.5 py-2 sm:py-1.5 rounded-xl bg-secondary hover:bg-secondary/80 border border-border text-muted-foreground hover:text-foreground text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <X className="size-3.5 shrink-0" />
                <span>終了</span>
              </button>
            </div>
          </div>
        </div>
      )}

      <AppFooter className="mt-4 pb-safe" />
    </div>
  );
}
