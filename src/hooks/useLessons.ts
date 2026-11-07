import { useEffect, useState, useCallback, useRef, useMemo } from 'react'
import { supabase } from '../lib/supabase'
import { Lesson, DEFAULT_LESSONS, WeekType } from '../types/database'

const getErrorMessage = (error: unknown, fallback: string) => {
  if (error && typeof error === 'object' && 'code' in error) {
    const errObj = error as { code?: string; message?: string };
    if (errObj.code === '42501' || errObj.message?.toLowerCase().includes('row-level security') || errObj.message?.toLowerCase().includes('permission denied')) {
      return '権限エラー: Supabase RLSにより操作が拒否されました。管理者として再ログインしてください。';
    }
  }
  return error instanceof Error ? error.message : fallback
}

// クライアント側での操作前セッション認証チェック
const ensureAuthenticatedSession = async () => {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session?.user) {
    throw new Error('管理者としてログインしていません。時間割の編集・削除には管理者権限が必要です。');
  }
  return session;
};

const CACHE_TTL_MS = 5 * 60 * 1000 // 5分間のキャッシュ有効期限

export function useLessons() {
  const lastFetchTimeRef = useRef(0)
  const [allLessons, setAllLessons] = useState<Lesson[]>(() => {
    const cached = localStorage.getItem('opentimetable-cached-lessons')
    if (cached) {
      try {
        const parsed = JSON.parse(cached) as Lesson[]
        return parsed.map(l => ({ ...l, week_type: l.week_type || 'current' }))
      } catch {
        return []
      }
    }
    return []
  })
  const [loading, setLoading] = useState(() => {
    const cached = localStorage.getItem('opentimetable-cached-lessons')
    return cached ? false : true
  })
  const [error, setError] = useState<string | null>(null)

  // 今週のレッスン一覧（後方互換性）
  const lessons = useMemo(() => {
    const filtered = allLessons.filter(l => (l.week_type || 'current') === 'current')
    return filtered.length > 0 ? filtered : DEFAULT_LESSONS
  }, [allLessons])

  // 翌週のレッスン一覧
  const nextLessons = useMemo(() => {
    return allLessons.filter(l => l.week_type === 'next')
  }, [allLessons])

  // 翌週に授業データが存在するか
  const hasDataForNextWeek = useMemo(() => {
    return nextLessons.some(l => l.period >= 1 && l.period <= 7 && Boolean(l.lesson_name?.trim()))
  }, [nextLessons])

  const fetchLessons = useCallback(async (isAdmin = false, force = false) => {
    lastFetchTimeRef.current = Date.now()
    if (!isAdmin && !force) {
      const cachedTimeStr = localStorage.getItem('opentimetable-cached-lessons-time')
      const cached = localStorage.getItem('opentimetable-cached-lessons')
      if (cachedTimeStr && cached) {
        const cachedTime = parseInt(cachedTimeStr, 10)
        if (!isNaN(cachedTime) && Date.now() - cachedTime < CACHE_TTL_MS) {
          setLoading(false)
          return
        }
      }
    }

    try {
      const { data, error } = await supabase
        .from('lessons')
        .select('*')
      if (error) throw error

      const nowStr = Date.now().toString()

      if (!data || data.length === 0) {
        if (isAdmin) {
          const { data: { session } } = await supabase.auth.getSession()
          if (!session?.user) {
            console.warn('Admin seed skipped: Not authenticated')
            const fallback = DEFAULT_LESSONS.map(l => ({ ...l, week_type: 'current' as WeekType }))
            setAllLessons(fallback)
            localStorage.setItem('opentimetable-cached-lessons', JSON.stringify(fallback))
            localStorage.setItem('opentimetable-cached-lessons-time', nowStr)
          } else {
            console.log('Seeding initial lessons data into Supabase...')
            const { error: seedError } = await supabase
              .from('lessons')
              .upsert(
                DEFAULT_LESSONS.map(l => ({
                  week_type: 'current',
                  day_of_week: l.day_of_week,
                  period: l.period,
                  lesson_name: l.lesson_name
                }))
              )
            if (seedError) {
              console.error('Failed to seed default lessons:', seedError)
              const fallback = DEFAULT_LESSONS.map(l => ({ ...l, week_type: 'current' as WeekType }))
              setAllLessons(fallback)
              localStorage.setItem('opentimetable-cached-lessons', JSON.stringify(fallback))
              localStorage.setItem('opentimetable-cached-lessons-time', nowStr)
            } else {
              const { data: seededData } = await supabase
                .from('lessons')
                .select('*')
              const finalData = (seededData || DEFAULT_LESSONS).map(l => ({ ...l, week_type: l.week_type || 'current' }))
              setAllLessons(finalData)
              localStorage.setItem('opentimetable-cached-lessons', JSON.stringify(finalData))
              localStorage.setItem('opentimetable-cached-lessons-time', nowStr)
            }
          }
        } else {
          const fallback = DEFAULT_LESSONS.map(l => ({ ...l, week_type: 'current' as WeekType }))
          setAllLessons(fallback)
          localStorage.setItem('opentimetable-cached-lessons', JSON.stringify(fallback))
          localStorage.setItem('opentimetable-cached-lessons-time', nowStr)
        }
      } else {
        const normalized = data.map(l => ({ ...l, week_type: (l.week_type as WeekType) || 'current' }))
        setAllLessons(normalized)
        localStorage.setItem('opentimetable-cached-lessons', JSON.stringify(normalized))
        localStorage.setItem('opentimetable-cached-lessons-time', nowStr)
      }
      setError(null)
    } catch (err: unknown) {
      console.error('Error fetching lessons:', err)
      const cached = localStorage.getItem('opentimetable-cached-lessons')
      if (!cached) {
        setAllLessons(DEFAULT_LESSONS.map(l => ({ ...l, week_type: 'current' as WeekType })))
      }
      setError(getErrorMessage(err, '授業データの取得に失敗しました'))
    } finally {
      setLoading(false)
    }
  }, []);

  useEffect(() => {
    fetchLessons(false)

    // リアルタイムのデータベース変更を監視して即時再読み込み
    const channel = supabase
      .channel('lessons-realtime')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'lessons'
        },
        () => {
          if (Date.now() - lastFetchTimeRef.current < 2000) {
            return
          }
          fetchLessons(false, true)
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [fetchLessons])

  const saveLesson = async (day_of_week: string, period: number, lesson_name: string, week_type: WeekType = 'current') => {
    await ensureAuthenticatedSession()
    try {
      if (!lesson_name.trim()) {
        const { error } = await supabase
          .from('lessons')
          .delete()
          .match({ week_type, day_of_week, period })
        if (error) throw error
        await fetchLessons(true, true)
        return
      }

      const { error } = await supabase
        .from('lessons')
        .upsert(
          { week_type, day_of_week, period, lesson_name, updated_at: new Date().toISOString() },
          { onConflict: 'week_type,day_of_week,period' }
        )
      
      if (error) throw error
      await fetchLessons(true, true)
    } catch (err: unknown) {
      console.error('Error saving lesson:', err)
      throw new Error(getErrorMessage(err, '授業データの保存に失敗しました'))
    }
  }

  const deleteLesson = async (day_of_week: string, period: number, week_type: WeekType = 'current') => {
    await ensureAuthenticatedSession()
    try {
      const { error } = await supabase
        .from('lessons')
        .delete()
        .match({ week_type, day_of_week, period })
      if (error) throw error
      await fetchLessons(true, true)
    } catch (err: unknown) {
      console.error('Error deleting lesson:', err)
      throw new Error(getErrorMessage(err, '授業データの削除に失敗しました'))
    }
  }

  const saveLessonsBatch = async (cells: { day_of_week: string; period: number }[], lesson_name: string, week_type: WeekType = 'current') => {
    if (cells.length === 0) return
    await ensureAuthenticatedSession()
    try {
      if (!lesson_name.trim()) {
        await deleteLessonsBatch(cells, week_type)
        return
      }

      const validDays = new Set(['mon', 'tue', 'wed', 'thu', 'fri', 'sat'])
      const safeCells = cells.filter(c => validDays.has(c.day_of_week) && Number.isInteger(c.period) && c.period >= 0 && c.period <= 7)
      if (safeCells.length === 0) return

      const rows = safeCells.map(c => ({
        week_type,
        day_of_week: c.day_of_week,
        period: c.period,
        lesson_name,
        updated_at: new Date().toISOString()
      }))

      const { error } = await supabase
        .from('lessons')
        .upsert(rows, { onConflict: 'week_type,day_of_week,period' })
      
      if (error) throw error
      await fetchLessons(true, true)
    } catch (err: unknown) {
      console.error('Error saving lessons batch:', err)
      throw new Error(getErrorMessage(err, '一括保存に失敗しました'))
    }
  }

  const deleteLessonsBatch = async (cells: { day_of_week: string; period: number }[], week_type: WeekType = 'current') => {
    if (cells.length === 0) return
    await ensureAuthenticatedSession()
    try {
      const validDays = new Set(['mon', 'tue', 'wed', 'thu', 'fri', 'sat'])
      const safeCells = cells.filter(c => validDays.has(c.day_of_week) && Number.isInteger(c.period) && c.period >= 0 && c.period <= 7)
      if (safeCells.length === 0) return

      const filterStr = safeCells.map(c => `and(week_type.eq.${week_type},day_of_week.eq.${c.day_of_week},period.eq.${c.period})`).join(',')
      const { error } = await supabase
        .from('lessons')
        .delete()
        .or(filterStr)
      if (error) throw error
      await fetchLessons(true, true)
    } catch (err: unknown) {
      console.error('Error deleting lessons batch:', err)
      throw new Error(getErrorMessage(err, '一括削除に失敗しました'))
    }
  }

  // 翌週の時間割を今週の時間割へ昇格（ロールオーバー）
  const rolloverNextToCurrent = async () => {
    await ensureAuthenticatedSession()
    try {
      // 1. 今週の通常時限コマ（1〜7）をクリア
      const { error: delError } = await supabase
        .from('lessons')
        .delete()
        .eq('week_type', 'current')
        .gte('period', 1)
        .lte('period', 7)
      if (delError) throw delError

      // 2. 翌週コマを取得
      const { data: nextData, error: fetchError } = await supabase
        .from('lessons')
        .select('*')
        .eq('week_type', 'next')
      if (fetchError) throw fetchError

      if (nextData && nextData.length > 0) {
        // 3. 翌週データを今週データとしてUPSERT
        const currentRows = nextData.map(l => ({
          week_type: 'current' as WeekType,
          day_of_week: l.day_of_week,
          period: l.period,
          lesson_name: l.lesson_name,
          updated_at: new Date().toISOString()
        }))
        const { error: insError } = await supabase
          .from('lessons')
          .upsert(currentRows, { onConflict: 'week_type,day_of_week,period' })
        if (insError) throw insError

        // 4. 翌週データをクリア
        const { error: clearError } = await supabase
          .from('lessons')
          .delete()
          .eq('week_type', 'next')
        if (clearError) throw clearError
      }

      await fetchLessons(true, true)
    } catch (err: unknown) {
      console.error('Error rolling over week:', err)
      throw new Error(getErrorMessage(err, '週の切り替え（反映）に失敗しました'))
    }
  }

  // 今週の時間割を翌週へ複製
  const copyCurrentToNextWeek = async () => {
    await ensureAuthenticatedSession()
    try {
      // 1. 既存の翌週データをクリア
      const { error: delError } = await supabase
        .from('lessons')
        .delete()
        .eq('week_type', 'next')
      if (delError) throw delError

      // 2. 今週データを複製
      const currentList = allLessons.filter(l => (l.week_type || 'current') === 'current' && l.period >= 1 && l.period <= 7)
      if (currentList.length > 0) {
        const nextRows = currentList.map(l => ({
          week_type: 'next' as WeekType,
          day_of_week: l.day_of_week,
          period: l.period,
          lesson_name: l.lesson_name,
          updated_at: new Date().toISOString()
        }))
        const { error: insError } = await supabase
          .from('lessons')
          .upsert(nextRows, { onConflict: 'week_type,day_of_week,period' })
        if (insError) throw insError
      }

      await fetchLessons(true, true)
    } catch (err: unknown) {
      console.error('Error copying current to next week:', err)
      throw new Error(getErrorMessage(err, '翌週へのコピーに失敗しました'))
    }
  }

  const resetToDefaultLessons = async (week_type: WeekType = 'current') => {
    await ensureAuthenticatedSession()
    try {
      const { error: delError } = await supabase
        .from('lessons')
        .delete()
        .eq('week_type', week_type)
      if (delError) throw delError

      const defaultRows = DEFAULT_LESSONS.map(l => ({
        week_type,
        day_of_week: l.day_of_week,
        period: l.period,
        lesson_name: l.lesson_name,
        updated_at: new Date().toISOString()
      }))

      const { error: insertError } = await supabase
        .from('lessons')
        .insert(defaultRows)
      if (insertError) throw insertError

      await fetchLessons(true, true)
    } catch (err: unknown) {
      console.error('Error resetting lessons:', err)
      throw new Error(getErrorMessage(err, '時間割の初期化に失敗しました'))
    }
  }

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
    refetch: fetchLessons
  }
}

