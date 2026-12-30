import { useCallback, useEffect, useMemo, useState } from 'react';
import type { DayOfWeek, Lesson, WeekType } from '../../src/types/database';
import { SITE_CONFIG } from '../../src/config/site';
import { getWeekDates } from '../../src/lib/dateUtils';
import {
  getDefaultLessonsForDemoWeek,
  getDemoLessons,
  setDemoLessons,
  subscribeDemoStore,
} from '../demoStore';

const VALID_DAYS = new Set<DayOfWeek>(['mon', 'tue', 'wed', 'thu', 'fri', 'sat']);

export function useLessons() {
  const maxPeriods = SITE_CONFIG.schedule.maxPeriods;
  const [allLessons, setAllLessons] = useState<Lesson[]>(() => getDemoLessons());

  useEffect(() => {
    return subscribeDemoStore(() => {
      setAllLessons(getDemoLessons());
    });
  }, []);

  const lessons = useMemo(
    () => allLessons.filter((l) => (l.week_type || 'current') === 'current'),
    [allLessons],
  );

  const nextLessons = useMemo(
    () => allLessons.filter((l) => l.week_type === 'next'),
    [allLessons],
  );

  const hasDataForNextWeek = useMemo(
    () =>
      nextLessons.some(
        (l) => l.period >= 1 && l.period <= maxPeriods && Boolean(l.lesson_name?.trim()),
      ),
    [nextLessons, maxPeriods],
  );

  const fetchLessons = useCallback(async (): Promise<Lesson[]> => {
    const latest = getDemoLessons();
    setAllLessons(latest);
    return latest;
  }, []);

  const saveLesson = useCallback(
    async (
      day_of_week: string,
      period: number,
      lesson_name: string,
      week_type: WeekType = 'current',
    ) => {
      const current = getDemoLessons();
      const filtered = current.filter(
        (l) =>
          !(
            (l.week_type || 'current') === week_type &&
            l.day_of_week === day_of_week &&
            l.period === period
          ),
      );

      if (!lesson_name.trim()) {
        setDemoLessons(filtered);
        return;
      }

      setDemoLessons([
        ...filtered,
        {
          week_type,
          day_of_week: day_of_week as DayOfWeek,
          period,
          lesson_name,
          updated_at: new Date().toISOString(),
        },
      ]);
    },
    [],
  );

  const deleteLesson = useCallback(
    async (day_of_week: string, period: number, week_type: WeekType = 'current') => {
      const current = getDemoLessons();
      setDemoLessons(
        current.filter(
          (l) =>
            !(
              (l.week_type || 'current') === week_type &&
              l.day_of_week === day_of_week &&
              l.period === period
            ),
        ),
      );
    },
    [],
  );

  const deleteLessonsBatch = useCallback(
    async (cells: { day_of_week: string; period: number }[], week_type: WeekType = 'current') => {
      const targetKeys = new Set(cells.map((c) => `${c.day_of_week}-${c.period}`));
      const current = getDemoLessons();
      setDemoLessons(
        current.filter(
          (l) =>
            !(
              (l.week_type || 'current') === week_type &&
              targetKeys.has(`${l.day_of_week}-${l.period}`)
            ),
        ),
      );
    },
    [],
  );

  const saveLessonsBatch = useCallback(
    async (
      cells: { day_of_week: string; period: number }[],
      lesson_name: string,
      week_type: WeekType = 'current',
    ) => {
      if (!lesson_name.trim()) {
        await deleteLessonsBatch(cells, week_type);
        return;
      }

      const targetKeys = new Set(cells.map((c) => `${c.day_of_week}-${c.period}`));
      const current = getDemoLessons();
      const kept = current.filter(
        (l) =>
          !(
            (l.week_type || 'current') === week_type &&
            targetKeys.has(`${l.day_of_week}-${l.period}`)
          ),
      );
      const nowIso = new Date().toISOString();
      const added: Lesson[] = cells
        .filter(
          (c) =>
            VALID_DAYS.has(c.day_of_week as DayOfWeek) &&
            Number.isInteger(c.period) &&
            c.period >= 0 &&
            c.period <= maxPeriods,
        )
        .map((c) => ({
          week_type,
          day_of_week: c.day_of_week as DayOfWeek,
          period: c.period,
          lesson_name,
          updated_at: nowIso,
        }));
      setDemoLessons([...kept, ...added]);
    },
    [deleteLessonsBatch, maxPeriods],
  );

  const rolloverNextToCurrent = useCallback(async () => {
    const all = getDemoLessons();
    const nextOnly = all.filter((l) => l.week_type === 'next');
    const hasValidNext = nextOnly.some(
      (l) => l.period >= 1 && l.period <= maxPeriods && Boolean(l.lesson_name?.trim()),
    );
    if (!hasValidNext) {
      throw new Error('翌週の授業データが登録されていないため反映を中止しました。');
    }
    const nowIso = new Date().toISOString();
    setDemoLessons(
      nextOnly.map((l) => ({
        ...l,
        week_type: 'current' as WeekType,
        updated_at: nowIso,
      })),
    );
  }, [maxPeriods]);

  const copyCurrentToNextWeek = useCallback(async () => {
    const all = getDemoLessons();
    const currentOnly = all.filter((l) => (l.week_type || 'current') === 'current');
    const nextWeekDates = getWeekDates('next');
    const nowIso = new Date().toISOString();
    const copied = currentOnly
      .filter((l) => !nextWeekDates[l.day_of_week]?.isHoliday)
      .map((l) => ({
        ...l,
        week_type: 'next' as WeekType,
        updated_at: nowIso,
      }));
    setDemoLessons([...currentOnly, ...copied]);
  }, []);

  const resetToDefaultLessons = useCallback(async (week_type: WeekType = 'current') => {
    const all = getDemoLessons();
    const others = all.filter((l) => (l.week_type || 'current') !== week_type);
    const defaults = getDefaultLessonsForDemoWeek(week_type);
    setDemoLessons([...others, ...defaults]);
  }, []);

  const importLessonsData = useCallback(
    async (
      entries: {
        week_type?: WeekType;
        day_of_week: DayOfWeek;
        period: number;
        lesson_name: string;
      }[],
    ) => {
      const nowIso = new Date().toISOString();
      const deduped = new Map<string, Lesson>();

      for (const item of entries) {
        const wk: WeekType = item.week_type === 'next' ? 'next' : 'current';
        if (!VALID_DAYS.has(item.day_of_week)) continue;
        if (!Number.isInteger(item.period) || item.period < 0 || item.period > maxPeriods) continue;
        const maxLen = item.period === 0 ? 1000 : 80;
        const cleaned = item.lesson_name.replace(/[<>]/g, '').trim().slice(0, maxLen);
        if (!cleaned) continue;

        deduped.set(`${wk}:${item.day_of_week}:${item.period}`, {
          week_type: wk,
          day_of_week: item.day_of_week,
          period: item.period,
          lesson_name: cleaned,
          updated_at: nowIso,
        });
      }

      const allValid = Array.from(deduped.values());
      const importedCurrent = allValid.filter((r) => r.week_type === 'current');
      const importedNext = allValid.filter((r) => r.week_type === 'next');

      if (importedCurrent.length === 0 && importedNext.length === 0) {
        throw new Error('取り込み可能な授業データが見つかりませんでした。');
      }

      const existing = getDemoLessons();
      const nextState: Lesson[] = [
        ...(importedCurrent.length > 0
          ? importedCurrent
          : existing.filter((l) => (l.week_type || 'current') === 'current')),
        ...(importedNext.length > 0
          ? importedNext
          : existing.filter((l) => l.week_type === 'next')),
      ];

      setDemoLessons(nextState);
      return { currentCount: importedCurrent.length, nextCount: importedNext.length };
    },
    [maxPeriods],
  );

  return {
    lessons,
    nextLessons,
    allLessons,
    hasDataForNextWeek,
    loading: false,
    error: null,
    saveLesson,
    deleteLesson,
    saveLessonsBatch,
    deleteLessonsBatch,
    rolloverNextToCurrent,
    copyCurrentToNextWeek,
    resetToDefaultLessons,
    importLessonsData,
    refetch: fetchLessons,
  };
}
