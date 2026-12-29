import { useEffect, useState, useCallback, useRef, useMemo } from 'react';
import { Lesson, DEFAULT_LESSONS, WeekType } from '../types/database';
import { getWeekDates } from '../lib/dateUtils';
import { safeStorageGet, safeStorageSet, safeStorageRemove } from '../lib/storage';
import { SITE_CONFIG } from '../config/site';

const CACHE_KEY = 'opentimetable-cached-lessons';
const CACHE_TIME_KEY = 'opentimetable-cached-lessons-time';
const CACHE_TTL_MS = 5 * 60 * 1000;

const getDefaultLessonsForWeek = (weekType: WeekType): Lesson[] => {
  const weekDates = getWeekDates(weekType);
  return DEFAULT_LESSONS.filter((l) => !weekDates[l.day_of_week]?.isHoliday);
};

function isValidLessonArray(value: unknown): value is Lesson[] {
  if (!Array.isArray(value)) return false;
  return value.every(
    (item) =>
      item !== null &&
      typeof item === 'object' &&
      typeof (item as Lesson).day_of_week === 'string' &&
      typeof (item as Lesson).period === 'number' &&
      typeof (item as Lesson).lesson_name === 'string',
  );
}

function readValidatedCache(): Lesson[] | null {
  const raw = safeStorageGet(CACHE_KEY);
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!isValidLessonArray(parsed)) {
      safeStorageRemove(CACHE_KEY);
      safeStorageRemove(CACHE_TIME_KEY);
      return null;
    }
    return parsed.map((l) => ({ ...l, week_type: l.week_type || 'current' }));
  } catch {
    safeStorageRemove(CACHE_KEY);
    safeStorageRemove(CACHE_TIME_KEY);
    return null;
  }
}

export interface FetchLessonsResult {
  ok: boolean;
  lessons: Lesson[];
  demo?: boolean;
  error?: string;
}

export function usePublicLessons() {
  const requestSeqRef = useRef(0);
  const abortControllerRef = useRef<AbortController | null>(null);
  const mountedRef = useRef(true);

  const initialCache = useMemo(() => readValidatedCache(), []);
  const [allLessons, setAllLessons] = useState<Lesson[]>(() => initialCache ?? []);
  const [hasLoadedFromNetwork, setHasLoadedFromNetwork] = useState(false);
  const [isDemo, setIsDemo] = useState(false);
  const [loading, setLoading] = useState(() => initialCache === null);
  const [error, setError] = useState<string | null>(null);

  const lessons = useMemo(() => {
    const filtered = allLessons.filter((l) => (l.week_type || 'current') === 'current');
    if (filtered.length > 0) return filtered;
    return hasLoadedFromNetwork && allLessons.length > 0
      ? filtered
      : getDefaultLessonsForWeek('current');
  }, [allLessons, hasLoadedFromNetwork]);

  const nextLessons = useMemo(() => {
    return allLessons.filter((l) => l.week_type === 'next');
  }, [allLessons]);

  const hasDataForNextWeek = useMemo(() => {
    return nextLessons.some(
      (l) =>
        l.period >= 1 &&
        l.period <= SITE_CONFIG.schedule.maxPeriods &&
        Boolean(l.lesson_name?.trim()),
    );
  }, [nextLessons]);

  const fetchLessons = useCallback(
    async (force = false): Promise<FetchLessonsResult> => {
      const seq = ++requestSeqRef.current;

      if (!force) {
        const cachedTimeStr = safeStorageGet(CACHE_TIME_KEY);
        const cached = readValidatedCache();
        if (cachedTimeStr && cached) {
          const cachedTime = parseInt(cachedTimeStr, 10);
          if (!Number.isNaN(cachedTime) && Date.now() - cachedTime < CACHE_TTL_MS) {
            if (mountedRef.current) {
              setAllLessons(cached);
              setLoading(false);
              setError(null);
            }
            return { ok: true, lessons: cached };
          }
        }
      }

      abortControllerRef.current?.abort();
      const controller = new AbortController();
      abortControllerRef.current = controller;

      try {
        const response = await fetch('/api/lessons', {
          headers: { Accept: 'application/json' },
          cache: force ? 'no-cache' : 'default',
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error(`サーバーから時間割を取得できませんでした (HTTP ${response.status})`);
        }

        const json = (await response.json()) as {
          status?: string;
          demo?: boolean;
          lessons?: unknown;
        };
        if (!isValidLessonArray(json.lessons)) {
          throw new Error('時間割データの形式が不正です');
        }

        if (!mountedRef.current || seq !== requestSeqRef.current) {
          return { ok: true, lessons: json.lessons, demo: Boolean(json.demo) };
        }

        const resolvedData: Lesson[] =
          json.lessons.length > 0
            ? json.lessons.map((l) => ({ ...l, week_type: (l.week_type as WeekType) || 'current' }))
            : getDefaultLessonsForWeek('current').map((l) => ({
                ...l,
                week_type: 'current' as WeekType,
              }));

        setAllLessons(resolvedData);
        setHasLoadedFromNetwork(true);
        setIsDemo(Boolean(json.demo));
        setError(null);
        safeStorageSet(CACHE_KEY, JSON.stringify(resolvedData));
        safeStorageSet(CACHE_TIME_KEY, String(Date.now()));

        return { ok: true, lessons: resolvedData, demo: Boolean(json.demo) };
      } catch (err: unknown) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          return { ok: false, lessons: allLessons };
        }

        const message =
          err instanceof Error && err.message
            ? err.message
            : '授業データの取得に失敗しました。通信状況を確認してください。';

        const fallback =
          readValidatedCache() ??
          getDefaultLessonsForWeek('current').map((l) => ({
            ...l,
            week_type: 'current' as WeekType,
          }));

        if (mountedRef.current && seq === requestSeqRef.current) {
          if (allLessons.length === 0) {
            setAllLessons(fallback);
          }
          setError(message);
        }

        return { ok: false, lessons: fallback, error: message };
      } finally {
        if (mountedRef.current && seq === requestSeqRef.current) {
          setLoading(false);
        }
      }
    },
    [allLessons],
  );

  useEffect(() => {
    mountedRef.current = true;
    const initTimer = setTimeout(() => {
      if (mountedRef.current) {
        void fetchLessons(false);
      }
    }, 0);

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        void fetchLessons(false);
      }
    };

    const handleOnline = () => {
      void fetchLessons(true);
    };

    const handleStorage = (e: StorageEvent) => {
      if (e.key === CACHE_KEY) {
        const updated = readValidatedCache();
        if (updated && mountedRef.current) {
          setAllLessons(updated);
        }
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('online', handleOnline);
    window.addEventListener('storage', handleStorage);

    return () => {
      mountedRef.current = false;
      clearTimeout(initTimer);
      abortControllerRef.current?.abort();
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('storage', handleStorage);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return {
    lessons,
    nextLessons,
    allLessons,
    hasDataForNextWeek,
    isDemo,
    loading,
    error,
    refetch: fetchLessons,
  };
}
