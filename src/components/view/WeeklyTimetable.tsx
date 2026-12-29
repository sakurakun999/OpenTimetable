import { useMemo } from 'react';
import {
  DayOfWeek,
  Lesson,
  DAYS_LIST,
  DAYS_OF_WEEK_JP,
  STANDARD_PERIODS_50,
  getScheduleInfoForDay,
  getPeriodsForDay,
  getLastPeriodNumForDay,
} from '../../types/database';
import type { WeekDayDateInfo } from '../../lib/dateUtils';
import { getLessonColorClass, findLesson } from '../../lib/utils';
import { SmartLessonName } from '../ui/SmartLessonName';

interface WeeklyTimetableProps {
  lessons: Lesson[];
  todayKey: DayOfWeek | null;
  currentPeriodNum: number;
  weekDates: Record<DayOfWeek, WeekDayDateInfo>;
  hasSaturday?: boolean;
}

export function WeeklyTimetable({
  lessons,
  todayKey,
  currentPeriodNum,
  weekDates,
  hasSaturday = false,
}: WeeklyTimetableProps) {
  const visibleDays = useMemo<DayOfWeek[]>(
    () => (hasSaturday ? [...DAYS_LIST, 'sat'] : DAYS_LIST),
    [hasSaturday],
  );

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

  const cellMergeMap = useMemo(() => {
    const map: Record<
      DayOfWeek,
      Record<number, { isMergedChild: boolean; rowSpan: number; periods: number[] }>
    > = {
      mon: {},
      tue: {},
      wed: {},
      thu: {},
      fri: {},
      sat: {},
    };

    visibleDays.forEach((day) => {
      let pIdx = 0;
      while (pIdx < STANDARD_PERIODS_50.length) {
        const startP = STANDARD_PERIODS_50[pIdx];
        const lesson = findLesson(lessons, day, startP.num);
        const lessonName = lesson?.lesson_name?.trim() || '';

        if (!lessonName) {
          map[day][startP.num] = { isMergedChild: false, rowSpan: 1, periods: [startP.num] };
          pIdx++;
          continue;
        }

        let span = 1;
        const mergedPeriods = [startP.num];
        while (pIdx + span < STANDARD_PERIODS_50.length) {
          const nextP = STANDARD_PERIODS_50[pIdx + span];
          const nextLesson = findLesson(lessons, day, nextP.num);
          const nextLessonName = nextLesson?.lesson_name?.trim() || '';
          if (nextLessonName === lessonName) {
            map[day][nextP.num] = { isMergedChild: true, rowSpan: 0, periods: [] };
            mergedPeriods.push(nextP.num);
            span++;
          } else {
            break;
          }
        }

        map[day][startP.num] = { isMergedChild: false, rowSpan: span, periods: mergedPeriods };
        pIdx += span;
      }
    });

    return map;
  }, [visibleDays, lessons]);

  return (
    <div className="w-full h-full flex-1 min-h-0 flex flex-col overflow-x-auto overflow-y-hidden rounded-2xl border border-border bg-card/60 glass shadow-md animate-fade-in transition-all duration-300 ease-in-out touch-pan-x weekly-card-container">
      <div
        role="table"
        aria-label="週間授業時間割"
        className={`w-full h-full ${hasSaturday ? 'min-w-[680px] sm:min-w-[820px]' : 'min-w-[580px] sm:min-w-[700px]'} grid relative`}
        style={{
          gridTemplateColumns: `minmax(60px, 72px) repeat(${visibleDays.length}, minmax(0, 1fr))`,
          gridTemplateRows: `40px repeat(${STANDARD_PERIODS_50.length}, minmax(0, 1fr))`,
        }}
      >
        <div role="row" className="contents">
          <div
            role="columnheader"
            style={{ gridRow: 1, gridColumn: 1 }}
            className="sticky left-0 z-30 border-b border-r border-border bg-card/95 backdrop-blur-md flex items-center justify-center text-xs sm:text-sm text-muted-foreground font-bold shadow-sm"
          >
            時限
          </div>

          {visibleDays.map((day, dIdx) => {
            const isToday = todayKey !== null && day === todayKey;
            const scheduleInfo = dayScheduleMap[day]?.scheduleInfo;
            const badgeLabel = scheduleInfo?.badgeLabel ?? null;
            const isLastCol = dIdx === visibleDays.length - 1;
            const dateInfo = weekDates[day];

            return (
              <div
                key={day}
                role="columnheader"
                style={{ gridRow: 1, gridColumn: dIdx + 2 }}
                title={dateInfo?.holidayName || undefined}
                className={`border-b ${isLastCol ? '' : 'border-r'} border-border bg-secondary/30 flex items-center justify-center py-1 px-1 text-sm sm:text-base font-black ${
                  isToday ? 'text-blue-600 dark:text-blue-200' : 'text-foreground'
                }`}
              >
                <div className="flex items-center gap-1 sm:gap-1.5 leading-none whitespace-nowrap">
                  <span>{DAYS_OF_WEEK_JP[day]}</span>
                  {dateInfo && (
                    <span
                      className={`text-xs font-mono tabular-nums font-semibold ${
                        dateInfo.isHoliday
                          ? 'text-rose-600 dark:text-rose-400'
                          : isToday
                            ? 'text-blue-600/80 dark:text-blue-300/80'
                            : 'text-muted-foreground'
                      }`}
                    >
                      {dateInfo.label}
                    </span>
                  )}
                  {badgeLabel && (
                    <span className="text-xs sm:text-sm text-amber-600 dark:text-amber-400 font-bold opacity-90">
                      ({badgeLabel})
                    </span>
                  )}
                  {isToday && (
                    <>
                      <span className="size-2 rounded-full bg-blue-500 shrink-0" aria-hidden="true" />
                      <span className="sr-only">（今日）</span>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {STANDARD_PERIODS_50.map((p) => {
          const todayLessonAtPeriod = todayKey ? findLesson(lessons, todayKey, p.num) : undefined;
          const hasTodayLessonAtPeriod = Boolean(todayLessonAtPeriod?.lesson_name?.trim());
          const isCurrentTime =
            todayKey !== null &&
            currentPeriodNum !== -1 &&
            p.num === currentPeriodNum &&
            hasTodayLessonAtPeriod;
          const gridRow = p.num + 1;
          const isLastPeriodRow = p.num === STANDARD_PERIODS_50.length;

          return (
            <div key={p.num} role="row" className="contents">
              <div
                role="rowheader"
                style={{ gridRow, gridColumn: 1 }}
                className={`sticky left-0 z-20 border-r ${isLastPeriodRow ? '' : 'border-b'} border-border/80 bg-card/95 backdrop-blur-md flex flex-col items-center justify-center p-0.5 sm:p-1 select-none transition-colors shadow-sm overflow-hidden ${
                  isCurrentTime
                    ? 'bg-blue-500/10 dark:bg-blue-950/40 text-blue-600 dark:text-blue-300'
                    : ''
                }`}
              >
                <span
                  className={`text-sm sm:text-lg md:text-xl font-black font-mono tabular-nums leading-none ${
                    isCurrentTime ? 'text-blue-600 dark:text-blue-200' : 'text-foreground'
                  }`}
                >
                  {p.num}
                </span>
                <div className="flex flex-col items-center justify-center font-mono tabular-nums mt-0.5 sm:mt-1 leading-none sm:leading-tight text-center">
                  <span className="text-xs sm:text-sm text-muted-foreground font-semibold">
                    {p.start}
                  </span>
                  <span
                    className="hidden sm:block text-xs text-muted-foreground/50 leading-none my-0.5 font-bold"
                    aria-hidden="true"
                  >
                    ~
                  </span>
                  <span className="text-xs sm:text-sm text-muted-foreground font-semibold mt-0.5 sm:mt-0">
                    {p.end}
                  </span>
                </div>
              </div>

              {visibleDays.map((day, dIdx) => {
                const mergeInfo = cellMergeMap[day]?.[p.num];
                if (mergeInfo?.isMergedChild) return null;

                const colIndex = dIdx + 2;
                const isLastCol = dIdx === visibleDays.length - 1;
                const dayData = dayScheduleMap[day];
                const spanCount = mergeInfo?.rowSpan || 1;
                const startRow = p.num + 1;
                const isLastRow = p.num + spanCount - 1 === STANDARD_PERIODS_50.length;
                const lesson = findLesson(lessons, day, p.num);
                const hasLesson = Boolean(lesson?.lesson_name?.trim());
                const isToday = day === todayKey;
                const isCurrentActive =
                  isToday &&
                  currentPeriodNum !== -1 &&
                  hasLesson &&
                  (mergeInfo?.periods || [p.num]).includes(currentPeriodNum);
                const displayLessonName = hasLesson && lesson ? lesson.lesson_name : '';
                const colorClass = hasLesson ? getLessonColorClass(displayLessonName) : '';

                const dayPeriods = dayData.periods;
                const startPeriodInfo = dayPeriods.find((dp) => dp.num === p.num);
                const endPeriodNum = p.num + spanCount - 1;
                const endPeriodInfo = dayPeriods.find((dp) => dp.num === endPeriodNum);
                const scheduleInfo = dayData.scheduleInfo;
                const isNonStandard = scheduleInfo.type !== 'standard';

                const cellAriaLabel = `${DAYS_OF_WEEK_JP[day]}${p.num}限${spanCount > 1 ? `〜${p.num + spanCount - 1}限` : ''}: ${displayLessonName || '空きコマ'}`;

                return (
                  <div
                    key={`${day}-${p.num}`}
                    role="cell"
                    aria-rowspan={spanCount > 1 ? spanCount : undefined}
                    aria-label={cellAriaLabel}
                    style={{
                      gridColumn: colIndex,
                      gridRow: `${startRow} / span ${spanCount}`,
                    }}
                    className={`${isLastCol ? '' : 'border-r'} ${isLastRow ? '' : 'border-b'} border-border/50 p-1 sm:p-2 flex flex-col min-w-0 h-full`}
                  >
                    {hasLesson ? (
                      <div
                        className={`relative w-full h-full min-w-0 py-1.5 sm:py-2 px-1 sm:px-2 ${colorClass} rounded-xl border shadow-sm transition-all duration-200 overflow-hidden ${
                          isNonStandard && startPeriodInfo && endPeriodInfo
                            ? 'grid grid-rows-[1fr_auto_1fr] items-center justify-items-center'
                            : 'flex flex-col items-center justify-center'
                        } ${
                          isCurrentActive
                            ? 'ring-2 ring-blue-500 dark:ring-blue-400 ring-offset-1 ring-offset-background border-blue-500/80 z-10 shadow-[0_0_12px_rgba(59,130,246,0.25)]'
                            : ''
                        }`}
                      >
                        {isNonStandard && startPeriodInfo && endPeriodInfo && (
                          <span className="row-start-1 self-end pb-0.5 sm:pb-1 text-xs font-mono tabular-nums opacity-90 leading-none font-semibold select-none text-center tracking-tight">
                            {startPeriodInfo.start}-{endPeriodInfo.end}
                          </span>
                        )}
                        <div
                          className={
                            isNonStandard && startPeriodInfo && endPeriodInfo
                              ? 'row-start-2 w-full min-w-0 flex justify-center'
                              : 'w-full min-w-0 flex justify-center'
                          }
                        >
                          <SmartLessonName
                            name={displayLessonName}
                            spanCount={spanCount}
                            context="weekly"
                          />
                        </div>
                      </div>
                    ) : (
                      <div className="flex flex-col items-center justify-center w-full h-full rounded-xl bg-secondary/15 dark:bg-zinc-950/40 border border-dashed border-border/40 dark:border-zinc-800/70 transition-colors">
                        {isNonStandard && startPeriodInfo && p.num <= dayData.lastPeriodNum && (
                          <span className="text-xs font-mono tabular-nums text-muted-foreground/80 leading-none mb-0.5 select-none font-semibold tracking-tight">
                            {startPeriodInfo.start}-{startPeriodInfo.end}
                          </span>
                        )}
                        <span className="text-muted-foreground/40 text-sm sm:text-base font-mono select-none">
                          -
                        </span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>
    </div>
  );
}
