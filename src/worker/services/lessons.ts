import { createClient } from '@supabase/supabase-js';
import { getScheduleInfoForDay } from '../../lib/scheduleEngine';
import type { Lesson, DayOfWeek, WeekType } from '../../types/database';
import type { Env } from '../types';
import { sanitizeLessonText } from '../middleware/security';

let cachedLessons: Lesson[] | null = null;
let cacheTimestamp = 0;
const CACHE_TTL_MS = 60 * 1000; // 60秒

export function invalidateLessonsCache(): void {
  cachedLessons = null;
  cacheTimestamp = 0;
}

export async function fetchLessonsWithCache(env: Env): Promise<Lesson[]> {
  const now = Date.now();
  if (cachedLessons && (now - cacheTimestamp < CACHE_TTL_MS)) {
    return cachedLessons;
  }

  try {
    const supabase = createClient(env.SUPABASE_URL, env.SUPABASE_ANON_KEY);
    const { data: dbLessons, error } = await supabase
      .from('lessons')
      .select('*');

    if (error) {
      if (cachedLessons) {
        console.warn('Supabase fetch failed, falling back to cached lessons:', error.message);
        return cachedLessons;
      }
      throw error;
    }

    // 各レコードに week_type が無ければ 'current' を補完
    const normalized: Lesson[] = (dbLessons || []).map(l => ({
      ...l,
      week_type: (l.week_type as WeekType) || 'current'
    }));

    cachedLessons = normalized;
    cacheTimestamp = now;
    return cachedLessons;
  } catch (err) {
    if (cachedLessons) {
      console.warn('Supabase query error, falling back to cached lessons:', err);
      return cachedLessons;
    }
    throw err;
  }
}

export async function getScheduleData(
  env: Env,
  dayParam: string = 'all',
  periodNum: number | null = null,
  weekParam: string = 'current'
) {
  const allLessons: Lesson[] = await fetchLessonsWithCache(env);

  const buildWeekSchedule = (targetWeek: WeekType) => {
    const weekLessons = allLessons.filter(l => (l.week_type || 'current') === targetWeek);

    const getPeriodsForDayFormatted = (day: DayOfWeek) => {
      const scheduleInfo = getScheduleInfoForDay(day, weekLessons);
      const duration = scheduleInfo.duration;
      const periodsInfo = scheduleInfo.periods;

      const formattedPeriods = periodsInfo.map(p => {
        const lesson = weekLessons.find(l => l.day_of_week === day && l.period === p.num);
        return {
          period: p.num,
          start: p.start,
          end: p.end,
          lesson_name: lesson?.lesson_name || ''
        };
      });

      if (periodNum !== null) {
        return {
          duration,
          schedule_type: scheduleInfo.type,
          schedule_label: scheduleInfo.badgeLabel || '通常',
          periods: formattedPeriods.filter(p => p.period === periodNum)
        };
      }

      return {
        duration,
        schedule_type: scheduleInfo.type,
        schedule_label: scheduleInfo.badgeLabel || '通常',
        periods: formattedPeriods
      };
    };

    if (dayParam === 'all') {
      const days: DayOfWeek[] = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
      const schedule = days.map(d => {
        const { duration, schedule_type, schedule_label, periods } = getPeriodsForDayFormatted(d);
        return {
          day: d,
          duration,
          schedule_type,
          schedule_label,
          periods
        };
      });
      return { schedule };
    } else {
      const day = dayParam as DayOfWeek;
      const { duration, schedule_type, schedule_label, periods } = getPeriodsForDayFormatted(day);
      return {
        day,
        duration,
        schedule_type,
        schedule_label,
        periods
      };
    }
  };

  if (weekParam === 'all') {
    return {
      current: buildWeekSchedule('current'),
      next: buildWeekSchedule('next')
    };
  } else {
    const targetWeek: WeekType = weekParam === 'next' ? 'next' : 'current';
    return {
      week_type: targetWeek,
      ...buildWeekSchedule(targetWeek)
    };
  }
}

export interface SyncLessonInput {
  day_of_week: string;
  period: number;
  lesson_name: string;
}

export async function syncLessonsWithApiKey(
  env: Env,
  apiKey: string,
  weekType: WeekType,
  lessons: SyncLessonInput[]
): Promise<{ success: boolean; week_type: WeekType; inserted_count: number }> {
  if (!apiKey || typeof apiKey !== 'string' || apiKey.trim() === '') {
    throw new Error('API key is required.');
  }

  const clientWithApiKey = createClient(env.SUPABASE_URL, env.SUPABASE_ANON_KEY, {
    global: {
      headers: {
        'x-api-key': apiKey.trim()
      }
    }
  });

  // 曜日マッピング (mon〜sat, 1〜6, 漢字曜日に対応)
  const dayMapping: Record<string, DayOfWeek> = {
    mon: 'mon', tue: 'tue', wed: 'wed', thu: 'thu', fri: 'fri', sat: 'sat',
    '1': 'mon', '2': 'tue', '3': 'wed', '4': 'thu', '5': 'fri', '6': 'sat',
    '月': 'mon', '火': 'tue', '水': 'wed', '木': 'thu', '金': 'fri', '土': 'sat',
    '月曜日': 'mon', '火曜日': 'tue', '水曜日': 'wed', '木曜日': 'thu', '金曜日': 'fri', '土曜日': 'sat'
  };

  const safeLessons = lessons
    .map(l => {
      const rawDay = String(l.day_of_week ?? '').toLowerCase().trim();
      const normalizedDay = dayMapping[rawDay] || null;
      const period = Number(l.period);
      const rawName = String(l.lesson_name || (l as any).subject || '').trim();
      return {
        day: normalizedDay,
        period,
        rawName
      };
    })
    .filter((l): l is { day: DayOfWeek; period: number; rawName: string } => {
      return (
        l.day !== null &&
        Number.isInteger(l.period) &&
        l.period >= 1 &&
        l.period <= 7 &&
        l.rawName !== '' &&
        l.rawName !== '---'
      );
    })
    .map(l => ({
      day_of_week: l.day,
      period: l.period,
      lesson_name: sanitizeLessonText(l.rawName, 60)
    }));

  if (safeLessons.length > 35) {
    throw new Error('Too many lessons. Maximum allowed is 35 (7 periods x 5 days).');
  }

  // 1. 指定された週の既存通常時限コマ（1〜7）をクリア
  const { error: delError } = await clientWithApiKey
    .from('lessons')
    .delete()
    .eq('week_type', weekType)
    .gte('period', 1)
    .lte('period', 7);

  if (delError) {
    console.error('Delete existing lessons error:', delError);
    throw new Error(`Failed to clear existing lessons: ${delError.message}`);
  }

  // 2. 新しいコマをUPSERT
  if (safeLessons.length > 0) {
    const rows = safeLessons.map(l => ({
      week_type: weekType,
      day_of_week: l.day_of_week,
      period: l.period,
      lesson_name: l.lesson_name,
      updated_at: new Date().toISOString()
    }));

    const { error: insError } = await clientWithApiKey
      .from('lessons')
      .upsert(rows, { onConflict: 'week_type,day_of_week,period' });

    if (insError) {
      console.error('Insert lessons error:', insError);
      throw new Error(`Failed to insert lessons: ${insError.message}`);
    }
  }

  // キャッシュを破棄して即時反映
  invalidateLessonsCache();

  return {
    success: true,
    week_type: weekType,
    inserted_count: safeLessons.length
  };
}

// 監査ログ記録ヘルパー
export async function recordSyncAuditLog(
  env: Env,
  status: 'success' | 'failed' | 'blocked',
  weekType: WeekType | null,
  lessonsCount: number,
  clientIp: string,
  userAgent: string,
  errorMessage: string | null = null
): Promise<void> {
  try {
    const supabase = createClient(env.SUPABASE_URL, env.SUPABASE_ANON_KEY);
    await supabase.from('sync_audit_logs').insert({
      status,
      week_type: weekType,
      lessons_count: lessonsCount,
      client_ip: clientIp,
      user_agent: userAgent ? userAgent.slice(0, 150) : null,
      error_message: errorMessage ? errorMessage.slice(0, 200) : null
    });
  } catch (err) {
    console.error('Failed to write sync audit log:', err);
  }
}
