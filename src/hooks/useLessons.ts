import { useEffect, useState, useCallback, useRef, useMemo } from 'react';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { Lesson, DEFAULT_LESSONS, WeekType, DayOfWeek } from '../types/database';
import { getWeekDates } from '../lib/dateUtils';
import { safeStorageGet, safeStorageSet, safeStorageRemove } from '../lib/storage';
import { SITE_CONFIG } from '../config/site';

const CACHE_KEY = 'opentimetable-cached-lessons';
const CACHE_TIME_KEY = 'opentimetable-cached-lessons-time';
const CACHE_TTL_MS = 5 * 60 * 1000;
const VALID_DAYS = new Set<DayOfWeek>(['mon', 'tue', 'wed', 'thu', 'fri', 'sat']);

const getDefaultLessonsForWeek = (weekType: WeekType): Lesson[] => {
  const weekDates = getWeekDates(weekType);
  return DEFAULT_LESSONS.filter((l) => !weekDates[l.day_of_week]?.isHoliday);
};

const getErrorMessage = (error: unknown, fallback: string) => {
  if (error && typeof error === 'object' && 'code' in error) {
    const errObj = error as { code?: string; message?: string };
    if (
      errObj.code === '42501' ||
      errObj.message?.toLowerCase().includes('row-level security') ||
      errObj.message?.toLowerCase().includes('permission denied')
    ) {
      return '権限エラー: Supabase RLS により操作が拒否されました。管理者として再ログインしてください。';
    }
  }
  return error instanceof Error ? error.message : fallback;
};

const ensureAuthenticatedSession = async () => {
  if (!isSupabaseConfigured) {
    throw new Error('Supabase の環境変数が未設定のため保存できません。');
  }
  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (!session?.user) {
    throw new Error('管理者としてログインしていません。時間割の編集・削除には管理者権限が必要です。');
  }
  return session;
};

function isValidLessonList(value: unknown): value is Lesson[] {
  return (
    Array.isArray(value) &&
    value.every(
      (item) =>
        item !== null &&
        typeof item === 'object' &&
        typeof (item as Lesson).day_of_week === 'string' &&
        typeof (item as Lesson).period === 'number' &&
        typeof (item as Lesson).lesson_name === 'string',
    )
  );
}

function readAdminCache(): Lesson[] | null {
  const cached = safeStorageGet(CACHE_KEY);
  if (!cached) return null;
  try {
    const parsed: unknown = JSON.parse(cached);
    if (!isValidLessonList(parsed)) {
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

export function useLessons() {
  const requestSeqRef = useRef(0);
  const mountedRef = useRef(true);
  const maxPeriods = SITE_CONFIG.schedule.maxPeriods;

  const [allLessons, setAllLessons] = useState<Lesson[]>(() => readAdminCache() ?? []);
  const [loading, setLoading] = useState(() => isSupabaseConfigured && readAdminCache() === null);
  const [error, setError] = useState<string | null>(null);

  const lessons = useMemo(() => {
    const filtered = allLessons.filter((l) => (l.week_type || 'current') === 'current');
    return filtered.length > 0 ? filtered : getDefaultLessonsForWeek('current');
  }, [allLessons]);

  const nextLessons = useMemo(() => {
    return allLessons.filter((l) => l.week_type === 'next');
  }, [allLessons]);

  const hasDataForNextWeek = useMemo(() => {
    return nextLessons.some(
      (l) => l.period >= 1 && l.period <= maxPeriods && Boolean(l.lesson_name?.trim()),
    );
  }, [nextLessons, maxPeriods]);

  const fetchLessons = useCallback(async (isAdmin = false, force = false): Promise<Lesson[]> => {
    if (!isSupabaseConfigured) {
      const defaults = getDefaultLessonsForWeek('current').map((l) => ({
        ...l,
        week_type: 'current' as WeekType,
      }));
      if (mountedRef.current) {
        setAllLessons(defaults);
        setLoading(false);
        setError(null);
      }
      return defaults;
    }

    const seq = ++requestSeqRef.current;
    if (!isAdmin && !force) {
      const cachedTimeStr = safeStorageGet(CACHE_TIME_KEY);
      const cached = readAdminCache();
      if (cachedTimeStr && cached) {
        const cachedTime = parseInt(cachedTimeStr, 10);
        if (!isNaN(cachedTime) && Date.now() - cachedTime < CACHE_TTL_MS) {
          if (mountedRef.current) {
            setAllLessons(cached);
            setLoading(false);
          }
          return cached;
        }
      }
    }

    try {
      const { data, error } = await supabase.from('lessons').select('*');
      if (error) throw error;

      const nowStr = Date.now().toString();
      let resolvedData: Lesson[];

      if (!data || data.length === 0) {
        const defaultCurrent = getDefaultLessonsForWeek('current').map((l) => ({
          ...l,
          week_type: 'current' as WeekType,
        }));
        if (isAdmin) {
          const {
            data: { session },
          } = await supabase.auth.getSession();
          if (!session?.user) {
            resolvedData = defaultCurrent;
          } else {
            const { error: seedError } = await supabase.from('lessons').upsert(
              defaultCurrent.map((l) => ({
                week_type: 'current',
                day_of_week: l.day_of_week,
                period: l.period,
                lesson_name: l.lesson_name,
              })),
              { onConflict: 'week_type,day_of_week,period' },
            );
            if (seedError) {
              console.error('Failed to seed default lessons:', seedError);
              resolvedData = defaultCurrent;
            } else {
              const { data: seededData } = await supabase.from('lessons').select('*');
              resolvedData = (seededData || defaultCurrent).map((l) => ({
                ...l,
                week_type: (l.week_type as WeekType) || 'current',
              }));
            }
          }
        } else {
          resolvedData = defaultCurrent;
        }
      } else {
        resolvedData = data.map((l) => ({
          ...l,
          week_type: (l.week_type as WeekType) || 'current',
        }));
      }

      if (!mountedRef.current || seq !== requestSeqRef.current) {
        return resolvedData;
      }

      setAllLessons(resolvedData);
      safeStorageSet(CACHE_KEY, JSON.stringify(resolvedData));
      safeStorageSet(CACHE_TIME_KEY, nowStr);
      setError(null);
      return resolvedData;
    } catch (err: unknown) {
      console.error('Error fetching lessons:', err);
      const cached = readAdminCache();
      const fallbackData: Lesson[] =
        cached ??
        getDefaultLessonsForWeek('current').map((l) => ({
          ...l,
          week_type: 'current' as WeekType,
        }));
      if (mountedRef.current && seq === requestSeqRef.current) {
        if (!cached) {
          setAllLessons(fallbackData);
        }
        setError(getErrorMessage(err, '授業データの取得に失敗しました'));
      }
      return fallbackData;
    } finally {
      if (mountedRef.current && seq === requestSeqRef.current) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    const initTimer = setTimeout(() => {
      if (mountedRef.current) {
        void fetchLessons(false);
      }
    }, 0);

    if (!isSupabaseConfigured) {
      return () => {
        mountedRef.current = false;
        clearTimeout(initTimer);
      };
    }

    let activeChannel: ReturnType<typeof supabase.channel> | null = null;
    let realtimeDebounceTimer: ReturnType<typeof setTimeout> | null = null;

    const scheduleRealtimeRefetch = () => {
      if (realtimeDebounceTimer) clearTimeout(realtimeDebounceTimer);
      realtimeDebounceTimer = setTimeout(() => {
        realtimeDebounceTimer = null;
        if (mountedRef.current) {
          fetchLessons(true, true);
        }
      }, 350);
    };

    const subscribeRealtime = () => {
      if (activeChannel) return;
      activeChannel = supabase
        .channel(`lessons-realtime-${Date.now()}`)
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'lessons',
          },
          () => {
            scheduleRealtimeRefetch();
          },
        )
        .subscribe();
    };

    const unsubscribeRealtime = () => {
      if (realtimeDebounceTimer) {
        clearTimeout(realtimeDebounceTimer);
        realtimeDebounceTimer = null;
      }
      if (!activeChannel) return;
      supabase.removeChannel(activeChannel);
      activeChannel = null;
    };

    if (document.visibilityState === 'visible') {
      subscribeRealtime();
    }

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        subscribeRealtime();
        fetchLessons(false);
      } else {
        unsubscribeRealtime();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      mountedRef.current = false;
      clearTimeout(initTimer);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      unsubscribeRealtime();
    };
  }, [fetchLessons]);

  const saveLesson = useCallback(
    async (
      day_of_week: string,
      period: number,
      lesson_name: string,
      week_type: WeekType = 'current',
    ) => {
      await ensureAuthenticatedSession();
      try {
        if (!lesson_name.trim()) {
          const { error } = await supabase
            .from('lessons')
            .delete()
            .match({ week_type, day_of_week, period });
          if (error) throw error;
          await fetchLessons(true, true);
          return;
        }

        const { error } = await supabase.from('lessons').upsert(
          { week_type, day_of_week, period, lesson_name, updated_at: new Date().toISOString() },
          { onConflict: 'week_type,day_of_week,period' },
        );

        if (error) throw error;
        await fetchLessons(true, true);
      } catch (err: unknown) {
        console.error('Error saving lesson:', err);
        throw new Error(getErrorMessage(err, '授業データの保存に失敗しました'), { cause: err });
      }
    },
    [fetchLessons],
  );

  const deleteLesson = useCallback(
    async (day_of_week: string, period: number, week_type: WeekType = 'current') => {
      await ensureAuthenticatedSession();
      try {
        const { error } = await supabase
          .from('lessons')
          .delete()
          .match({ week_type, day_of_week, period });
        if (error) throw error;
        await fetchLessons(true, true);
      } catch (err: unknown) {
        console.error('Error deleting lesson:', err);
        throw new Error(getErrorMessage(err, '授業データの削除に失敗しました'), { cause: err });
      }
    },
    [fetchLessons],
  );

  const deleteLessonsBatch = useCallback(
    async (cells: { day_of_week: string; period: number }[], week_type: WeekType = 'current') => {
      if (cells.length === 0) return;
      await ensureAuthenticatedSession();
      try {
        const safeCells = cells.filter(
          (c) =>
            VALID_DAYS.has(c.day_of_week as DayOfWeek) &&
            Number.isInteger(c.period) &&
            c.period >= 0 &&
            c.period <= maxPeriods,
        );
        if (safeCells.length === 0) return;

        const filterStr = safeCells
          .map(
            (c) =>
              `and(week_type.eq.${week_type},day_of_week.eq.${c.day_of_week},period.eq.${c.period})`,
          )
          .join(',');
        const { error } = await supabase.from('lessons').delete().or(filterStr);
        if (error) throw error;
        await fetchLessons(true, true);
      } catch (err: unknown) {
        console.error('Error deleting lessons batch:', err);
        throw new Error(getErrorMessage(err, '一括削除に失敗しました'), { cause: err });
      }
    },
    [fetchLessons, maxPeriods],
  );

  const saveLessonsBatch = useCallback(
    async (
      cells: { day_of_week: string; period: number }[],
      lesson_name: string,
      week_type: WeekType = 'current',
    ) => {
      if (cells.length === 0) return;
      await ensureAuthenticatedSession();
      try {
        if (!lesson_name.trim()) {
          await deleteLessonsBatch(cells, week_type);
          return;
        }

        const safeCells = cells.filter(
          (c) =>
            VALID_DAYS.has(c.day_of_week as DayOfWeek) &&
            Number.isInteger(c.period) &&
            c.period >= 0 &&
            c.period <= maxPeriods,
        );
        if (safeCells.length === 0) return;

        const rows = safeCells.map((c) => ({
          week_type,
          day_of_week: c.day_of_week,
          period: c.period,
          lesson_name,
          updated_at: new Date().toISOString(),
        }));

        const { error } = await supabase
          .from('lessons')
          .upsert(rows, { onConflict: 'week_type,day_of_week,period' });

        if (error) throw error;
        await fetchLessons(true, true);
      } catch (err: unknown) {
        console.error('Error saving lessons batch:', err);
        throw new Error(getErrorMessage(err, '一括保存に失敗しました'), { cause: err });
      }
    },
    [deleteLessonsBatch, fetchLessons, maxPeriods],
  );

  const replaceWeekRowsSafely = useCallback(
    async (
      week_type: WeekType,
      nextRows: {
        week_type: WeekType;
        day_of_week: DayOfWeek;
        period: number;
        lesson_name: string;
        updated_at: string;
      }[],
      options?: { preservePeriodZero?: boolean },
    ) => {
      const { data: existingRows, error: existingErr } = await supabase
        .from('lessons')
        .select('day_of_week, period')
        .eq('week_type', week_type);
      if (existingErr) throw existingErr;

      if (nextRows.length > 0) {
        const { error: upsertErr } = await supabase
          .from('lessons')
          .upsert(nextRows, { onConflict: 'week_type,day_of_week,period' });
        if (upsertErr) throw upsertErr;
      }

      const keepKeys = new Set(nextRows.map((r) => `${r.day_of_week}-${r.period}`));
      const obsolete = (existingRows || []).filter((r) => {
        if (options?.preservePeriodZero && r.period === 0) return false;
        return !keepKeys.has(`${r.day_of_week}-${r.period}`);
      });

      if (obsolete.length > 0) {
        const filterStr = obsolete
          .map(
            (r) =>
              `and(week_type.eq.${week_type},day_of_week.eq.${r.day_of_week},period.eq.${r.period})`,
          )
          .join(',');
        const { error: delErr } = await supabase.from('lessons').delete().or(filterStr);
        if (delErr) throw delErr;
      }
    },
    [],
  );

  const rolloverNextToCurrent = useCallback(async () => {
    await ensureAuthenticatedSession();
    try {
      const { data: nextData, error: fetchError } = await supabase
        .from('lessons')
        .select('*')
        .eq('week_type', 'next');
      if (fetchError) throw fetchError;

      const hasValidNext = (nextData || []).some(
        (l) => l.period >= 1 && l.period <= maxPeriods && Boolean(l.lesson_name?.trim()),
      );
      if (!nextData || !hasValidNext) {
        throw new Error('翌週の授業データが登録されていないため反映を中止しました。');
      }

      const nowIso = new Date().toISOString();
      const currentRows = nextData.map((l) => ({
        week_type: 'current' as WeekType,
        day_of_week: l.day_of_week as DayOfWeek,
        period: l.period,
        lesson_name: l.lesson_name,
        updated_at: nowIso,
      }));
      await replaceWeekRowsSafely('current', currentRows);

      const { error: clearError } = await supabase.from('lessons').delete().eq('week_type', 'next');
      if (clearError) throw clearError;

      await fetchLessons(true, true);
    } catch (err: unknown) {
      console.error('Error rolling over week:', err);
      throw new Error(getErrorMessage(err, '週の切り替え（反映）に失敗しました'), { cause: err });
    }
  }, [fetchLessons, maxPeriods, replaceWeekRowsSafely]);

  const copyCurrentToNextWeek = useCallback(async () => {
    await ensureAuthenticatedSession();
    try {
      const { data: dbCurrent, error: fetchErr } = await supabase
        .from('lessons')
        .select('*')
        .eq('week_type', 'current');
      if (fetchErr) throw fetchErr;

      const nextWeekDates = getWeekDates('next');
      const currentRaw = (dbCurrent || []).filter((l) => l.period >= 1 && l.period <= maxPeriods);
      const sourceCurrent =
        currentRaw.length > 0 ? currentRaw : getDefaultLessonsForWeek('current');
      const currentList = sourceCurrent.filter(
        (l) => !nextWeekDates[l.day_of_week as DayOfWeek]?.isHoliday,
      );

      const nowIso = new Date().toISOString();
      const nextRows = currentList.map((l) => ({
        week_type: 'next' as WeekType,
        day_of_week: l.day_of_week as DayOfWeek,
        period: l.period,
        lesson_name: l.lesson_name,
        updated_at: nowIso,
      }));

      await replaceWeekRowsSafely('next', nextRows);
      await fetchLessons(true, true);
    } catch (err: unknown) {
      console.error('Error copying current to next week:', err);
      throw new Error(getErrorMessage(err, '翌週へのコピーに失敗しました'), { cause: err });
    }
  }, [fetchLessons, maxPeriods, replaceWeekRowsSafely]);

  const resetToDefaultLessons = useCallback(
    async (week_type: WeekType = 'current') => {
      await ensureAuthenticatedSession();
      try {
        const nowIso = new Date().toISOString();
        const defaultRows = getDefaultLessonsForWeek(week_type).map((l) => ({
          week_type,
          day_of_week: l.day_of_week,
          period: l.period,
          lesson_name: l.lesson_name,
          updated_at: nowIso,
        }));

        await replaceWeekRowsSafely(week_type, defaultRows);
        await fetchLessons(true, true);
      } catch (err: unknown) {
        console.error('Error resetting lessons:', err);
        throw new Error(getErrorMessage(err, '時間割の初期化に失敗しました'), { cause: err });
      }
    },
    [fetchLessons, replaceWeekRowsSafely],
  );

  // 汎用 JSON インポート（今週・翌週の安全な一括復元）
  const importLessonsData = useCallback(
    async (
      entries: {
        week_type?: WeekType;
        day_of_week: DayOfWeek;
        period: number;
        lesson_name: string;
      }[],
    ) => {
      await ensureAuthenticatedSession();
      try {
        const nowIso = new Date().toISOString();
        const deduped = new Map<
          string,
          {
            week_type: WeekType;
            day_of_week: DayOfWeek;
            period: number;
            lesson_name: string;
            updated_at: string;
          }
        >();

        for (const item of entries) {
          const wk: WeekType = item.week_type === 'next' ? 'next' : 'current';
          if (!VALID_DAYS.has(item.day_of_week)) continue;
          if (!Number.isInteger(item.period) || item.period < 0 || item.period > maxPeriods) {
            continue;
          }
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
        const currentRows = allValid.filter((r) => r.week_type === 'current');
        const nextRows = allValid.filter((r) => r.week_type === 'next');

        if (currentRows.length === 0 && nextRows.length === 0) {
          throw new Error('取り込み可能な授業データが見つかりませんでした。');
        }

        if (currentRows.length > 0) {
          await replaceWeekRowsSafely('current', currentRows);
        }
        if (nextRows.length > 0) {
          await replaceWeekRowsSafely('next', nextRows);
        }

        await fetchLessons(true, true);
        return { currentCount: currentRows.length, nextCount: nextRows.length };
      } catch (err: unknown) {
        console.error('Error importing lessons JSON:', err);
        throw new Error(getErrorMessage(err, 'JSON インポートに失敗しました'), { cause: err });
      }
    },
    [fetchLessons, maxPeriods, replaceWeekRowsSafely],
  );

  return {
    lessons,
    nextLessons,
    allLessons,
    hasDataForNextWeek,
    loading,
    error,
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
