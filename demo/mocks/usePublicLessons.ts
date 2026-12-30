import { useCallback, useEffect, useMemo, useState } from 'react';
import type { Lesson } from '../../src/types/database';
import { SITE_CONFIG } from '../../src/config/site';
import { getDemoLessons, subscribeDemoStore } from '../demoStore';

export interface FetchLessonsResult {
  ok: boolean;
  lessons: Lesson[];
  demo?: boolean;
  error?: string;
}

export function usePublicLessons() {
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
        (l) =>
          l.period >= 1 &&
          l.period <= SITE_CONFIG.schedule.maxPeriods &&
          Boolean(l.lesson_name?.trim()),
      ),
    [nextLessons],
  );

  const refetch = useCallback(async (): Promise<FetchLessonsResult> => {
    const latest = getDemoLessons();
    setAllLessons(latest);
    return { ok: true, lessons: latest, demo: true };
  }, []);

  return {
    lessons,
    nextLessons,
    allLessons,
    hasDataForNextWeek,
    isDemo: true,
    loading: false,
    error: null,
    refetch,
  };
}
