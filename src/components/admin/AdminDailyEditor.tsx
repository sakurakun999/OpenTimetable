import { useCallback, useRef } from 'react';
import { Check, Clock, Pencil, Plus } from 'lucide-react';
import {
  DAYS_OF_WEEK_JP,
  DAYS_SHORT_JP,
  DayOfWeek,
  Lesson,
  PeriodTimeInfo,
  ScheduleDayInfo,
  STANDARD_PERIODS_50,
} from '../../types/database';
import type { WeekDayDateInfo } from '../../lib/dateUtils';
import { getLessonColorClass } from '../../lib/utils';
import { SmartLessonName } from '../ui/SmartLessonName';
import { useDragCellSelection } from '../../hooks/useDragCellSelection';

interface AdminDailyEditorProps {
  visibleDays: DayOfWeek[];
  selectedDay: DayOfWeek;
  onSelectDay: (day: DayOfWeek) => void;
  weekDates: Record<DayOfWeek, WeekDayDateInfo>;
  lessonMap: Map<string, Lesson>;
  dayScheduleMap: Record<
    DayOfWeek,
    {
      periods: PeriodTimeInfo[];
      scheduleInfo: ScheduleDayInfo;
      lastPeriodNum: number;
    }
  >;
  isSelectMode: boolean;
  selectedCellKeys: string[];
  selectedKeySet: Set<string>;
  onChangeSelectedKeys: (keys: string[]) => void;
  onCellClick: (day: DayOfWeek, period: number, currentLesson?: Lesson) => void;
  onDayHeaderClick: (day: DayOfWeek) => void;
}

export function AdminDailyEditor({
  visibleDays,
  selectedDay,
  onSelectDay,
  weekDates,
  lessonMap,
  dayScheduleMap,
  isSelectMode,
  selectedCellKeys,
  selectedKeySet,
  onChangeSelectedKeys,
  onCellClick,
  onDayHeaderClick,
}: AdminDailyEditorProps) {
  const effectiveDay = visibleDays.includes(selectedDay) ? selectedDay : visibleDays[0];
  const tabRefs = useRef<Partial<Record<DayOfWeek, HTMLButtonElement | null>>>({});
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  const getDailyRangeKeys = useCallback((startKey: string, endKey: string): string[] => {
    const [startDay, startPeriodStr] = startKey.split('-');
    const [endDay, endPeriodStr] = endKey.split('-');
    if (startDay !== endDay) return [startKey];
    const startPeriod = Number(startPeriodStr);
    const endPeriod = Number(endPeriodStr);
    if (Number.isNaN(startPeriod) || Number.isNaN(endPeriod)) return [startKey];
    const minP = Math.min(startPeriod, endPeriod);
    const maxP = Math.max(startPeriod, endPeriod);
    const keys: string[] = [];
    for (let p = minP; p <= maxP; p++) {
      keys.push(`${startDay}-${p}`);
    }
    return keys;
  }, []);

  const {
    handleCellPointerDown: handleDailyPointerDown,
    shouldSuppressClick: shouldSuppressDailyClick,
  } = useDragCellSelection({
    enabled: isSelectMode,
    selectedKeys: selectedCellKeys,
    onChangeSelectedKeys,
    getRangeKeys: getDailyRangeKeys,
  });

  const currentDayData = dayScheduleMap[effectiveDay];
  const currentDateInfo = weekDates[effectiveDay];
  const currentScheduleInfo = currentDayData?.scheduleInfo;
  const isNonStandard = currentScheduleInfo && currentScheduleInfo.type !== 'standard';

  const getSelectedCountForDay = (day: DayOfWeek): number => {
    if (!isSelectMode) return 0;
    let count = 0;
    for (const p of STANDARD_PERIODS_50) {
      if (selectedKeySet.has(`${day}-${p.num}`)) count++;
    }
    return count;
  };

  return (
    <div className="space-y-3 md:hidden">
      <div
        role="tablist"
        aria-label="編集する曜日"
        className={`grid ${visibleDays.length === 6 ? 'grid-cols-6' : 'grid-cols-5'} gap-1.5`}
      >
        {visibleDays.map((day) => {
          const isSelected = effectiveDay === day;
          const dateInfo = weekDates[day];
          const badgeLabel = dayScheduleMap[day]?.scheduleInfo?.badgeLabel ?? null;
          const daySelectedCount = getSelectedCountForDay(day);

          return (
            <button
              key={day}
              ref={(el) => {
                tabRefs.current[day] = el;
              }}
              id={`admin-day-tab-${day}`}
              type="button"
              role="tab"
              aria-selected={isSelected}
              aria-controls={`admin-day-panel-${day}`}
              tabIndex={isSelected ? 0 : -1}
              onClick={() => onSelectDay(day)}
              onKeyDown={(e) => {
                const idx = visibleDays.indexOf(day);
                let nextDay: DayOfWeek | null = null;
                if (e.key === 'ArrowRight') {
                  e.preventDefault();
                  nextDay = visibleDays[(idx + 1) % visibleDays.length];
                } else if (e.key === 'ArrowLeft') {
                  e.preventDefault();
                  nextDay = visibleDays[(idx - 1 + visibleDays.length) % visibleDays.length];
                } else if (e.key === 'Home') {
                  e.preventDefault();
                  nextDay = visibleDays[0];
                } else if (e.key === 'End') {
                  e.preventDefault();
                  nextDay = visibleDays[visibleDays.length - 1];
                }
                if (nextDay) {
                  onSelectDay(nextDay);
                  tabRefs.current[nextDay]?.focus();
                }
              }}
              className={`relative min-h-[54px] rounded-xl border px-1 py-1.5 flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                isSelected
                  ? 'bg-foreground border-foreground text-background shadow-xs'
                  : 'bg-secondary/50 border-border text-muted-foreground hover:text-foreground hover:bg-secondary/80'
              }`}
            >
              <span className="text-base font-black leading-none select-none">
                {DAYS_SHORT_JP[day]}
              </span>
              {dateInfo && (
                <span
                  className={`text-xs font-mono tabular-nums font-semibold leading-none ${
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

              {daySelectedCount > 0 ? (
                <span
                  aria-label={`${daySelectedCount}件選択中`}
                  className="absolute -top-1.5 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-primary text-primary-foreground text-xs font-mono tabular-nums font-bold flex items-center justify-center ring-2 ring-background"
                >
                  {daySelectedCount}
                </span>
              ) : (
                badgeLabel && (
                  <span
                    aria-label={badgeLabel}
                    className="absolute top-1.5 right-1.5 size-1.5 rounded-full bg-rose-500"
                  />
                )
              )}
            </button>
          );
        })}
      </div>

      <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-secondary/40 border border-border">
        <div className="flex items-center gap-2 min-w-0 flex-wrap">
          <span className="text-sm font-bold text-foreground whitespace-nowrap">
            {DAYS_OF_WEEK_JP[effectiveDay]}
          </span>
          {currentDateInfo && (
            <span
              className={`text-xs font-mono tabular-nums font-semibold whitespace-nowrap ${
                currentDateInfo.isHoliday
                  ? 'text-rose-600 dark:text-rose-400'
                  : 'text-muted-foreground'
              }`}
            >
              {currentDateInfo.label}
              {currentDateInfo.holidayName ? ` ${currentDateInfo.holidayName}` : ''}
            </span>
          )}
          {currentScheduleInfo && (
            <span
              className={`text-xs px-2 py-0.5 rounded-md font-bold whitespace-nowrap ${
                isNonStandard
                  ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-500/25'
                  : 'bg-background border border-border text-muted-foreground'
              }`}
            >
              {currentScheduleInfo.fullLabel}
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() => onDayHeaderClick(effectiveDay)}
          className="inline-flex items-center gap-1.5 min-h-[34px] px-2.5 rounded-lg border border-border bg-background hover:bg-secondary text-foreground text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <Clock className="size-3.5 text-muted-foreground shrink-0" />
          <span>時程設定</span>
        </button>
      </div>

      <div
        id={`admin-day-panel-${effectiveDay}`}
        role="tabpanel"
        aria-labelledby={`admin-day-tab-${effectiveDay}`}
        onTouchStart={(e) => {
          if (isSelectMode) return;
          const touch = e.touches[0];
          if (!touch) return;
          touchStartRef.current = { x: touch.clientX, y: touch.clientY };
        }}
        onTouchEnd={(e) => {
          if (isSelectMode) {
            touchStartRef.current = null;
            return;
          }
          const start = touchStartRef.current;
          touchStartRef.current = null;
          const touch = e.changedTouches[0];
          if (!start || !touch) return;
          const dx = touch.clientX - start.x;
          const dy = touch.clientY - start.y;
          if (Math.abs(dx) < 56 || Math.abs(dx) <= Math.abs(dy) * 1.5) return;
          const currentIndex = visibleDays.indexOf(effectiveDay);
          if (currentIndex === -1) return;
          const nextIndex =
            dx < 0
              ? (currentIndex + 1) % visibleDays.length
              : (currentIndex - 1 + visibleDays.length) % visibleDays.length;
          onSelectDay(visibleDays[nextIndex]);
        }}
        className={`space-y-2 ${isSelectMode ? 'select-none' : 'touch-pan-y'}`}
      >
        {STANDARD_PERIODS_50.map((p) => {
          const cellKey = `${effectiveDay}-${p.num}`;
          const lesson = lessonMap.get(cellKey);
          const periodInfo = currentDayData?.periods.find((dp) => dp.num === p.num) ?? p;
          const isSelected = selectedKeySet.has(cellKey);
          const colorClass = lesson ? getLessonColorClass(lesson.lesson_name) : '';
          const actionLabel = isSelectMode
            ? isSelected
              ? '選択解除'
              : '選択'
            : lesson
              ? '編集'
              : '追加';

          return (
            <button
              key={cellKey}
              type="button"
              data-cell-key={cellKey}
              onPointerDown={(e) => {
                if (e.pointerType === 'mouse') {
                  handleDailyPointerDown(e, cellKey);
                }
              }}
              onClick={() => {
                if (isSelectMode && shouldSuppressDailyClick()) return;
                onCellClick(effectiveDay, p.num, lesson);
              }}
              aria-label={`${DAYS_OF_WEEK_JP[effectiveDay]}${p.num}限: ${
                lesson ? lesson.lesson_name : '空きコマ'
              } (${actionLabel})`}
              aria-pressed={isSelectMode ? isSelected : undefined}
              className={`w-full min-h-[62px] px-3 py-2.5 rounded-xl border flex items-center gap-3 text-left transition-all duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                isSelectMode ? 'touch-pan-y select-none' : ''
              } ${
                lesson ? colorClass : 'bg-card border-border/70 hover:bg-secondary/40'
              } ${
                isSelected
                  ? 'ring-2 ring-primary ring-offset-1 ring-offset-background border-primary/60 bg-primary/[0.10] dark:bg-primary/[0.22]'
                  : isSelectMode && selectedCellKeys.length > 0
                    ? 'opacity-80'
                    : ''
              }`}
            >
              <div className="w-[62px] shrink-0 flex flex-col justify-center">
                <div className="flex items-baseline gap-0.5 font-mono tabular-nums text-foreground leading-none">
                  <span className="text-base font-black">{p.num}</span>
                  <span className="text-xs font-bold text-muted-foreground">限</span>
                </div>
                <span className="text-xs font-mono tabular-nums text-muted-foreground mt-1 leading-none whitespace-nowrap">
                  {periodInfo.start}
                </span>
                <span className="text-xs font-mono tabular-nums text-muted-foreground/80 leading-tight whitespace-nowrap">
                  {periodInfo.end}
                </span>
              </div>

              <div className="flex-1 min-w-0">
                {lesson ? (
                  <SmartLessonName
                    name={lesson.lesson_name}
                    context="daily"
                    className="text-left px-0"
                    containerClassName="items-start my-0"
                  />
                ) : (
                  <div className="flex flex-col">
                    <span className="text-sm font-medium text-muted-foreground/75">空きコマ</span>
                    <span className="text-xs text-muted-foreground/60">
                      {isSelectMode ? 'タップ・ドラッグで選択' : 'タップして追加'}
                    </span>
                  </div>
                )}
              </div>

              <div className="shrink-0">
                {isSelectMode ? (
                  <span
                    aria-hidden="true"
                    className={`size-5 rounded-md border-2 flex items-center justify-center transition-all duration-150 ${
                      isSelected
                        ? 'bg-primary border-primary text-primary-foreground shadow-xs'
                        : 'border-foreground/25 dark:border-foreground/30 bg-background/80'
                    }`}
                  >
                    {isSelected && <Check className="size-3.5 stroke-[3]" />}
                  </span>
                ) : lesson ? (
                  <Pencil className="size-4 text-muted-foreground/70" aria-hidden="true" />
                ) : (
                  <Plus className="size-4 text-muted-foreground/60" aria-hidden="true" />
                )}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
