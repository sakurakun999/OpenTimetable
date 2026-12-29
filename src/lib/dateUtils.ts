import { SITE_CONFIG } from '../config/site';
import type { DayOfWeek, Lesson, WeekType } from '../types/database';
import { getJapaneseHolidayName } from './japaneseHolidays';

const JST_OFFSET_MS = 9 * 60 * 60 * 1000;

export const timeToMinutes = (timeStr: string): number => {
  const [h, m] = timeStr.split(':').map(Number);
  return h * 60 + m;
};

const ROLLOVER_THRESHOLD_MINUTES = timeToMinutes(SITE_CONFIG.schedule.rolloverTime);

export const getJSTParts = (date: Date = new Date()) => {
  const jst = new Date(date.getTime() + JST_OFFSET_MS);
  return {
    year: jst.getUTCFullYear(),
    month: jst.getUTCMonth() + 1,
    date: jst.getUTCDate(),
    hour: jst.getUTCHours(),
    minute: jst.getUTCMinutes(),
    day: jst.getUTCDay(),
  };
};

export const hasSaturdayLessons = (lessons: Lesson[]): boolean => {
  return lessons.some(
    (l) =>
      l.day_of_week === 'sat' &&
      l.period >= 1 &&
      l.period <= SITE_CONFIG.schedule.maxPeriods &&
      Boolean(l.lesson_name?.trim()),
  );
};

export const isWeekendShift = (
  date: Date = new Date(),
  hasCurrentSaturdayLessons: boolean = false,
): boolean => {
  const { hour, minute, day } = getJSTParts(date);
  const timeInMinutes = hour * 60 + minute;
  if (day === 0) return true;
  if (hasCurrentSaturdayLessons) {
    return day === 6 && timeInMinutes >= ROLLOVER_THRESHOLD_MINUTES;
  }
  if (day === 5 && timeInMinutes >= ROLLOVER_THRESHOLD_MINUTES) return true;
  if (day === 6) return true;
  return false;
};

export const getMostRecentSundayStartJstMs = (baseDate: Date = new Date()): number => {
  const { year, month, date: dateNum, day } = getJSTParts(baseDate);
  return Date.UTC(year, month - 1, dateNum - day, 0, 0, 0) - JST_OFFSET_MS;
};

export const hasUnpromotedPastNextLessons = (
  nextLessons: Lesson[],
  baseDate: Date = new Date(),
): boolean => {
  let latestUpdatedMs = -1;
  for (const lesson of nextLessons) {
    if (
      lesson.period < 1 ||
      lesson.period > SITE_CONFIG.schedule.maxPeriods ||
      !lesson.lesson_name?.trim()
    ) {
      continue;
    }
    if (!lesson.updated_at) continue;
    const ms = Date.parse(lesson.updated_at);
    if (!Number.isNaN(ms) && ms > latestUpdatedMs) {
      latestUpdatedMs = ms;
    }
  }

  if (latestUpdatedMs < 0) return false;
  return latestUpdatedMs < getMostRecentSundayStartJstMs(baseDate);
};

export const getDefaultWeekType = (): WeekType => 'current';

export const getActiveSchoolDay = (
  date: Date = new Date(),
  hasSaturdayLessonsFlag: boolean = false,
): DayOfWeek => {
  const { hour, minute, day } = getJSTParts(date);
  const timeInMinutes = hour * 60 + minute;

  const shouldRollover = timeInMinutes >= ROLLOVER_THRESHOLD_MINUTES;
  const shiftedDay = shouldRollover ? (day + 1) % 7 : day;

  const dayMap: Record<number, DayOfWeek> = {
    1: 'mon',
    2: 'tue',
    3: 'wed',
    4: 'thu',
    5: 'fri',
    6: hasSaturdayLessonsFlag ? 'sat' : 'mon',
    0: 'mon',
  };

  return dayMap[shiftedDay] || 'mon';
};

export const getJSTDateString = (date: Date = new Date()): string => {
  const { year, month, date: d } = getJSTParts(date);
  return `${year}-${String(month).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
};

export interface WeekDayDateInfo {
  year: number;
  month: number;
  day: number;
  label: string;
  isHoliday: boolean;
  holidayName: string | null;
}

export const getWeekDates = (
  weekType: WeekType,
  isPromotedNextWeek: boolean = false,
  baseDate: Date = new Date(),
): Record<DayOfWeek, WeekDayDateInfo> => {
  const { year, month, date: dateNum, day } = getJSTParts(baseDate);
  const diffToMonday = day === 0 ? 1 : 1 - day;

  let weekOffsetDays = 0;
  if (weekType === 'next') {
    weekOffsetDays = 7;
  } else if (isPromotedNextWeek && day !== 0) {
    weekOffsetDays = 7;
  }

  const mondayUtcMs = Date.UTC(year, month - 1, dateNum + diffToMonday + weekOffsetDays);
  const daysOrder: DayOfWeek[] = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
  const result = {} as Record<DayOfWeek, WeekDayDateInfo>;

  daysOrder.forEach((d, idx) => {
    const target = new Date(mondayUtcMs + idx * 86_400_000);
    const y = target.getUTCFullYear();
    const m = target.getUTCMonth() + 1;
    const dt = target.getUTCDate();
    const holidayName = SITE_CONFIG.schedule.enableJapaneseHolidays
      ? getJapaneseHolidayName(y, m, dt)
      : null;
    result[d] = {
      year: y,
      month: m,
      day: dt,
      label: `${m}/${dt}`,
      isHoliday: holidayName !== null,
      holidayName,
    };
  });

  return result;
};
