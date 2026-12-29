import { DEFAULT_LESSONS, type Lesson, type WeekType } from '../../types/database';
import { getWeekDates } from '../../lib/dateUtils';
import type { Env } from '../types';

let cachedLessons: Lesson[] | null = null;
let cacheTimestamp = 0;
let inFlightFetch: Promise<Lesson[]> | null = null;

const CACHE_TTL_MS = 60 * 1000;
const MAX_STALE_MS = 60 * 60 * 1000;
const FETCH_TIMEOUT_MS = 8000;

export interface FetchLessonsServiceResult {
  lessons: Lesson[];
  demo: boolean;
}

export async function fetchLessonsWithCache(env: Env): Promise<FetchLessonsServiceResult> {
  const supabaseUrl = env.SUPABASE_URL?.trim();
  const supabaseAnonKey = env.SUPABASE_ANON_KEY?.trim();

  // 環境変数未設定時はゼロ設定デモモードとしてサンプル時間割を返却
  if (!supabaseUrl || !supabaseAnonKey) {
    const weekDates = getWeekDates('current');
    const demoLessons: Lesson[] = DEFAULT_LESSONS.filter(
      (l) => !weekDates[l.day_of_week]?.isHoliday,
    ).map((l) => ({
      ...l,
      week_type: 'current' as WeekType,
    }));
    return { lessons: demoLessons, demo: true };
  }

  const now = Date.now();
  if (cachedLessons && now - cacheTimestamp < CACHE_TTL_MS) {
    return { lessons: cachedLessons, demo: false };
  }

  if (inFlightFetch) {
    const lessons = await inFlightFetch;
    return { lessons, demo: false };
  }

  inFlightFetch = (async () => {
    try {
      const baseUrl = supabaseUrl.replace(/\/$/, '');
      const response = await fetch(
        `${baseUrl}/rest/v1/lessons?select=id,week_type,day_of_week,period,lesson_name,updated_at`,
        {
          headers: {
            apikey: supabaseAnonKey,
            Authorization: `Bearer ${supabaseAnonKey}`,
            Accept: 'application/json',
          },
          signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
        },
      );

      if (!response.ok) {
        if (cachedLessons && now - cacheTimestamp < MAX_STALE_MS) {
          console.warn('Supabase REST fetch failed, falling back to cache:', response.status);
          return cachedLessons;
        }
        throw new Error(`Supabase REST error: HTTP ${response.status}`);
      }

      const dbLessons = (await response.json()) as Lesson[];
      const normalized: Lesson[] = (Array.isArray(dbLessons) ? dbLessons : []).map((l) => ({
        ...l,
        week_type: (l.week_type as WeekType) || 'current',
      }));

      cachedLessons = normalized;
      cacheTimestamp = Date.now();
      return cachedLessons;
    } catch (err) {
      if (cachedLessons && now - cacheTimestamp < MAX_STALE_MS) {
        console.warn('Supabase query error, falling back to cache:', err);
        return cachedLessons;
      }
      throw err;
    } finally {
      inFlightFetch = null;
    }
  })();

  const lessons = await inFlightFetch;
  return { lessons, demo: false };
}
