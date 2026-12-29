import { useMemo, useRef } from 'react';
import {
  DayOfWeek,
  Lesson,
  DAYS_LIST,
  DAYS_OF_WEEK_JP,
  DAYS_SHORT_JP,
  getScheduleInfoForDay,
  getPeriodsForDay,
} from '../../types/database';
import { WeekDayDateInfo, getJSTParts, timeToMinutes } from '../../lib/dateUtils';
import { getLessonColorClass, findLesson, getDailyUnifiedFontSizeClass } from '../../lib/utils';
import { SmartLessonName } from '../ui/SmartLessonName';

interface DailyTimetableProps {
  lessons: Lesson[];
  todayKey: DayOfWeek | null;
  selectedDay: DayOfWeek;
  setSelectedDay: (day: DayOfWeek) => void;
  effectiveCurrentPeriodNum: number;
  isAllLessonsFinishedOfToday: boolean;
  nextLessonStartPeriod?: number | null;
  weekDates: Record<DayOfWeek, WeekDayDateInfo>;
  hasSaturday?: boolean;
}

export function DailyTimetable({
  lessons,
  todayKey,
  selectedDay,
  setSelectedDay,
  effectiveCurrentPeriodNum,
  isAllLessonsFinishedOfToday,
  nextLessonStartPeriod = null,
  weekDates,
  hasSaturday = false,
}: DailyTimetableProps) {
  const visibleDays = useMemo<DayOfWeek[]>(
    () => (hasSaturday ? [...DAYS_LIST, 'sat'] : DAYS_LIST),
    [hasSaturday],
  );

  const tabRefs = useRef<Partial<Record<DayOfWeek, HTMLButtonElement | null>>>({});
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  const dayScheduleInfoMap = useMemo(() => {
    const map = {} as Record<DayOfWeek, ReturnType<typeof getScheduleInfoForDay>>;
    visibleDays.forEach((day) => {
      map[day] = getScheduleInfoForDay(day, lessons);
    });
    return map;
  }, [visibleDays, lessons]);

  const selectedPeriods = useMemo(
    () => getPeriodsForDay(selectedDay, lessons),
    [selectedDay, lessons],
  );

  const mergedCards = useMemo(() => {
    const cards: Array<{
      startPeriod: number;
      spanCount: number;
      periodNums: number[];
      lesson: Lesson | undefined;
    }> = [];

    let i = 0;
    while (i < selectedPeriods.length) {
      const currentP = selectedPeriods[i];
      const currentLesson = findLesson(lessons, selectedDay, currentP.num);
      const currentLessonName = currentLesson?.lesson_name?.trim() || '';

      if (!currentLessonName) {
        cards.push({
          startPeriod: currentP.num,
          spanCount: 1,
          periodNums: [currentP.num],
          lesson: undefined,
        });
        i++;
        continue;
      }

      let span = 1;
      const periodNums = [currentP.num];
      while (i + span < selectedPeriods.length) {
        const nextP = selectedPeriods[i + span];
        const nextLesson = findLesson(lessons, selectedDay, nextP.num);
        const nextLessonName = nextLesson?.lesson_name?.trim() || '';
        if (nextLessonName === currentLessonName) {
          periodNums.push(nextP.num);
          span++;
        } else {
          break;
        }
      }

      cards.push({
        startPeriod: currentP.num,
        spanCount: span,
        periodNums,
        lesson: currentLesson,
      });
      i += span;
    }
    return cards;
  }, [selectedDay, selectedPeriods, lessons]);

  const unifiedFontSizeClass = useMemo(() => {
    const lessonNames = mergedCards
      .filter((card): card is typeof card & { lesson: Lesson } => Boolean(card.lesson))
      .map((card) => card.lesson.lesson_name);
    return getDailyUnifiedFontSizeClass(lessonNames);
  }, [mergedCards]);

  const nowJst = getJSTParts(new Date());
  const nowMinutes = nowJst.hour * 60 + nowJst.minute;

  const activeCard = mergedCards.find(
    (c) =>
      selectedDay === todayKey &&
      !isAllLessonsFinishedOfToday &&
      Boolean(c.lesson?.lesson_name?.trim()) &&
      c.periodNums.includes(effectiveCurrentPeriodNum),
  );
  const nextCardAfterActive = activeCard
    ? mergedCards.find(
        (c) =>
          Boolean(c.lesson) &&
          c.startPeriod > activeCard.periodNums[activeCard.periodNums.length - 1],
      )
    : null;

  return (
    <div className="rounded-2xl border border-border bg-card/45 glass p-3 sm:p-3.5 md:p-4 pb-3 sm:pb-4 flex-1 min-h-0 flex flex-col gap-2.5 sm:gap-3 shadow-sm animate-fade-in daily-card-container">
      <div
        role="tablist"
        aria-label="表示曜日"
        className={`grid ${hasSaturday ? 'grid-cols-6' : 'grid-cols-5'} gap-1.5 sm:gap-2.5 w-full pb-2 sm:pb-3 border-b border-border/50 shrink-0 daily-tablist`}
      >
        {visibleDays.map((day) => {
          const isSelected = selectedDay === day;
          const isRealToday = todayKey !== null && day === todayKey;
          const scheduleInfo = dayScheduleInfoMap[day];
          const badgeLabel = scheduleInfo?.badgeLabel ?? null;
          const dateInfo = weekDates[day];

          return (
            <button
              key={day}
              ref={(el) => {
                tabRefs.current[day] = el;
              }}
              id={`daily-tab-${day}`}
              type="button"
              role="tab"
              aria-selected={isSelected}
              aria-controls={`daily-panel-${day}`}
              tabIndex={isSelected ? 0 : -1}
              onClick={() => setSelectedDay(day)}
              onKeyDown={(e) => {
                const currentIndex = visibleDays.indexOf(day);
                let targetDay: DayOfWeek | null = null;
                if (e.key === 'ArrowRight') {
                  e.preventDefault();
                  targetDay = visibleDays[(currentIndex + 1) % visibleDays.length];
                } else if (e.key === 'ArrowLeft') {
                  e.preventDefault();
                  targetDay =
                    visibleDays[(currentIndex - 1 + visibleDays.length) % visibleDays.length];
                } else if (e.key === 'Home') {
                  e.preventDefault();
                  targetDay = visibleDays[0];
                } else if (e.key === 'End') {
                  e.preventDefault();
                  targetDay = visibleDays[visibleDays.length - 1];
                }
                if (targetDay) {
                  setSelectedDay(targetDay);
                  tabRefs.current[targetDay]?.focus();
                }
              }}
              aria-label={`${DAYS_OF_WEEK_JP[day]}を選択`}
              className={`w-full h-14 sm:h-14 md:h-[60px] rounded-xl border transition-all duration-200 px-1 py-1 text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary flex items-center justify-center daily-tab-button cursor-pointer ${
                isSelected
                  ? 'bg-foreground border-foreground text-background font-bold shadow-sm'
                  : 'bg-secondary/40 border-border text-muted-foreground hover:text-foreground hover:bg-secondary/60'
              }`}
            >
              {isRealToday ? (
                <div className="flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5">
                  <div className="flex items-center gap-1 order-2 sm:order-1">
                    <span className="text-lg sm:text-2xl font-black leading-none select-none tracking-tight">
                      {DAYS_SHORT_JP[day]}
                    </span>
                    {dateInfo && (
                      <span
                        className={`text-xs font-mono tabular-nums font-semibold leading-none translate-y-[1px] ${
                          dateInfo.isHoliday
                            ? isSelected
                              ? 'text-rose-300 dark:text-rose-700'
                              : 'text-rose-600 dark:text-rose-400'
                            : isSelected
                              ? 'text-background/80'
                              : 'text-muted-foreground'
                        }`}
                      >
                        {dateInfo.label}
                      </span>
                    )}
                  </div>
                  <span
                    className={`inline-flex items-center justify-center h-[19px] sm:h-[20px] text-xs font-bold tracking-tight leading-none px-1.5 rounded-full order-1 sm:order-2 transition-colors ${
                      isSelected
                        ? 'bg-blue-500/25 text-blue-200 ring-1 ring-blue-400/40 dark:bg-blue-600/20 dark:text-blue-700 dark:ring-blue-600/30'
                        : 'bg-blue-500/10 text-blue-600 ring-1 ring-blue-500/20 dark:bg-blue-500/20 dark:text-blue-300 dark:ring-blue-400/30'
                    }`}
                  >
                    <span className="leading-none -translate-y-[0.5px]">今日</span>
                  </span>
                  {badgeLabel && (
                    <span
                      className={`text-xs sm:text-sm font-bold tabular-nums leading-none order-3 ${
                        isSelected
                          ? 'text-amber-200 dark:text-amber-700'
                          : 'text-amber-800 dark:text-amber-300'
                      }`}
                    >
                      {badgeLabel}
                    </span>
                  )}
                </div>
              ) : (
                <div className="flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5">
                  <div className="flex items-center gap-1">
                    <span className="text-lg sm:text-2xl font-black leading-none select-none tracking-tight">
                      {DAYS_SHORT_JP[day]}
                    </span>
                    {dateInfo && (
                      <span
                        className={`text-xs font-mono tabular-nums font-semibold leading-none translate-y-[1px] ${
                          dateInfo.isHoliday
                            ? isSelected
                              ? 'text-rose-300 dark:text-rose-700'
                              : 'text-rose-600 dark:text-rose-400'
                            : isSelected
                              ? 'text-background/80'
                              : 'text-muted-foreground'
                        }`}
                      >
                        {dateInfo.label}
                      </span>
                    )}
                  </div>
                  {badgeLabel && (
                    <span
                      className={`text-xs sm:text-sm font-bold tabular-nums leading-none ${
                        isSelected
                          ? 'text-amber-200 dark:text-amber-700'
                          : 'text-amber-800 dark:text-amber-300'
                      }`}
                    >
                      {badgeLabel}
                    </span>
                  )}
                </div>
              )}
            </button>
          );
        })}
      </div>

      <div
        id={`daily-panel-${selectedDay}`}
        role="tabpanel"
        aria-labelledby={`daily-tab-${selectedDay}`}
        tabIndex={0}
        onTouchStart={(e) => {
          if (e.touches.length !== 1) {
            touchStartRef.current = null;
            return;
          }
          const touch = e.touches[0];
          if (!touch) return;
          touchStartRef.current = { x: touch.clientX, y: touch.clientY };
        }}
        onTouchCancel={() => {
          touchStartRef.current = null;
        }}
        onTouchEnd={(e) => {
          const start = touchStartRef.current;
          touchStartRef.current = null;
          const touch = e.changedTouches[0];
          if (!start || !touch) return;
          const dx = touch.clientX - start.x;
          const dy = touch.clientY - start.y;
          if (Math.abs(dx) < 56 || Math.abs(dx) <= Math.abs(dy) * 1.5) return;
          const currentIndex = visibleDays.indexOf(selectedDay);
          if (currentIndex === -1) return;
          const nextIndex =
            dx < 0
              ? (currentIndex + 1) % visibleDays.length
              : (currentIndex - 1 + visibleDays.length) % visibleDays.length;
          setSelectedDay(visibleDays[nextIndex]);
        }}
        className="relative mt-1 sm:mt-1.5 flex-1 min-h-0 overflow-hidden touch-pan-y transition-all duration-300 ease-in-out p-1.5 sm:p-2 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary rounded-xl daily-timeline-panel"
      >
        <div
          style={{
            gridTemplateRows: `repeat(${selectedPeriods.length}, minmax(0, 1fr))`,
          }}
          className="grid grid-cols-[58px_16px_1fr] sm:grid-cols-[68px_20px_1fr] gap-x-2.5 sm:gap-x-3.5 gap-y-1.5 sm:gap-y-2 h-full items-stretch transition-all duration-300 ease-in-out daily-timeline-grid"
        >
          <div
            style={{
              gridColumn: 2,
              gridRow: `1 / span ${selectedPeriods.length}`,
              pointerEvents: 'none',
            }}
            className="relative w-full h-full flex justify-center"
          >
            <div className="w-0.5 bg-border/60 dark:bg-zinc-800/80 my-2 h-[calc(100%-16px)]" />
          </div>

          {selectedPeriods.map((period, idx) => {
            const lesson = findLesson(lessons, selectedDay, period.num);
            const hasLesson = Boolean(lesson?.lesson_name?.trim());
            const isCurrentTime =
              selectedDay === todayKey &&
              !isAllLessonsFinishedOfToday &&
              hasLesson &&
              period.num === effectiveCurrentPeriodNum;
            const isPast =
              selectedDay === todayKey &&
              (isAllLessonsFinishedOfToday || nowMinutes >= timeToMinutes(period.end));
            const gridRowIndex = idx + 1;

            return (
              <div key={period.num} style={{ gridRow: gridRowIndex, display: 'contents' }}>
                <div
                  style={{ gridRow: gridRowIndex, gridColumn: 1 }}
                  className={`text-right select-none flex flex-col justify-center min-h-0 transition-all duration-300 py-0.5 daily-period-cell ${
                    isPast ? 'opacity-80 saturate-[0.7]' : ''
                  }`}
                >
                  <div
                    className={`font-mono tabular-nums leading-none flex items-baseline justify-end ${
                      isCurrentTime ? 'text-blue-600 dark:text-blue-200' : 'text-foreground/85'
                    }`}
                  >
                    <span className="text-lg sm:text-xl md:text-2xl font-black daily-period-num">
                      {period.num}
                    </span>
                    <span className="text-xs sm:text-sm md:text-base font-bold ml-0.5 opacity-80 daily-period-unit">
                      限
                    </span>
                  </div>
                  <div className="text-xs sm:text-sm text-muted-foreground font-mono tabular-nums font-semibold mt-1 leading-none daily-period-time">
                    {period.start}
                  </div>
                </div>

                <div
                  style={{ gridRow: gridRowIndex, gridColumn: 2 }}
                  className={`relative z-10 flex items-center justify-center shrink-0 min-h-0 transition-all duration-300 ${
                    isPast ? 'opacity-70 saturate-[0.7]' : ''
                  }`}
                >
                  {isCurrentTime ? (
                    <div className="size-2.5 sm:size-3 rounded-full bg-blue-500 ring-4 ring-blue-500/30 shadow-[0_0_8px_rgba(59,130,246,0.4)]" />
                  ) : (
                    <div
                      className={`size-2 sm:size-2.5 rounded-full border-2 ${
                        hasLesson
                          ? 'bg-foreground border-foreground'
                          : 'bg-background border-border'
                      }`}
                    />
                  )}
                </div>
              </div>
            );
          })}

          {mergedCards.map((card) => {
            const hasCardLesson = Boolean(card.lesson?.lesson_name?.trim());
            const isCurrentActive =
              selectedDay === todayKey &&
              !isAllLessonsFinishedOfToday &&
              hasCardLesson &&
              card.periodNums.includes(effectiveCurrentPeriodNum);
            const lastCardPeriod = selectedPeriods.find(
              (p) => p.num === card.periodNums[card.periodNums.length - 1],
            );
            const isPast =
              selectedDay === todayKey &&
              (isAllLessonsFinishedOfToday ||
                (lastCardPeriod ? nowMinutes >= timeToMinutes(lastCardPeriod.end) : false));

            const isNext =
              selectedDay === todayKey &&
              !isAllLessonsFinishedOfToday &&
              !isCurrentActive &&
              Boolean(card.lesson) &&
              (activeCard
                ? nextCardAfterActive?.startPeriod === card.startPeriod
                : nextLessonStartPeriod !== null && card.startPeriod === nextLessonStartPeriod);

            const displayLessonName = card.lesson ? card.lesson.lesson_name : '';
            const colorClass = card.lesson ? getLessonColorClass(displayLessonName) : '';
            const startIdx = selectedPeriods.findIndex((p) => p.num === card.startPeriod) + 1;

            return (
              <div
                key={card.startPeriod}
                style={{
                  gridRow: `${startIdx} / span ${card.spanCount}`,
                  gridColumn: 3,
                }}
                className={`transition-all duration-300 ease-in-out h-full ${
                  isPast ? 'opacity-80 saturate-[0.7]' : ''
                }`}
              >
                <div
                  className={`p-2 px-3 sm:p-2.5 sm:px-4 rounded-xl border transition-all duration-300 ease-in-out flex items-center justify-between gap-2.5 w-full h-full daily-lesson-card ${
                    card.lesson
                      ? colorClass
                      : 'bg-secondary/15 dark:bg-zinc-950/40 border-border/40 dark:border-zinc-800/70'
                  } ${
                    isCurrentActive
                      ? 'ring-2 ring-blue-500 dark:ring-blue-400 ring-offset-2 ring-offset-background border-blue-500/80 shadow-[0_0_12px_rgba(59,130,246,0.25)] z-10'
                      : ''
                  }`}
                >
                  {card.lesson ? (
                    <>
                      <SmartLessonName
                        name={displayLessonName}
                        spanCount={card.spanCount}
                        context="daily"
                        fontSizeClass={unifiedFontSizeClass}
                        className="text-left"
                        containerClassName="items-start w-auto flex-1 my-0"
                      />

                      {isNext && !isCurrentActive && (
                        <div className="flex items-center gap-1.5 shrink-0">
                          <span className="text-xs sm:text-sm font-bold tracking-wider text-blue-700 dark:text-blue-300 bg-blue-500/15 border border-blue-500/25 px-2 py-0.5 rounded shadow-sm">
                            次
                          </span>
                        </div>
                      )}
                    </>
                  ) : (
                    <span className="text-muted-foreground/40 text-base sm:text-lg md:text-xl font-mono font-bold select-none w-full text-center">
                      -
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
