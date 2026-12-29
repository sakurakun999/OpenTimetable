import { SITE_CONFIG } from '../config/site';

export type DayOfWeek = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat';
export type WeekType = 'current' | 'next';

export interface Lesson {
  id?: string;
  week_type?: WeekType;
  day_of_week: DayOfWeek;
  period: number;
  lesson_name: string;
  updated_at?: string;
}

export const DAYS_OF_WEEK_JP: Record<DayOfWeek, string> = {
  mon: '月曜日',
  tue: '火曜日',
  wed: '水曜日',
  thu: '木曜日',
  fri: '金曜日',
  sat: '土曜日',
};

export const DAYS_SHORT_JP: Record<DayOfWeek, string> = {
  mon: '月',
  tue: '火',
  wed: '水',
  thu: '木',
  fri: '金',
  sat: '土',
};

export const DAYS_LIST: DayOfWeek[] = ['mon', 'tue', 'wed', 'thu', 'fri'];

export const DEFAULT_LESSONS: Lesson[] = SITE_CONFIG.defaultLessons;

export interface PeriodTimeInfo {
  num: number;
  start: string;
  end: string;
}

export interface SpecialScheduleConfig {
  type: 'uniform' | 'custom';
  duration?: number;
  breakMinutes?: number;
  lunchBreakMinutes?: number;
  startTime?: string;
  periods?: PeriodTimeInfo[];
}

export interface ScheduleDayInfo {
  type: 'standard' | 'shortened_45' | 'shortened_40' | 'special';
  badgeLabel: string | null;
  fullLabel: string;
  duration: number;
  periods: PeriodTimeInfo[];
}

export {
  addMinutesToTime,
  calculateUniformPeriods,
  STANDARD_PERIODS_50,
  STANDARD_PERIODS_45,
  STANDARD_PERIODS_40,
  getScheduleInfoForDay,
  getLessonDurationForDay,
  getPeriodsForDay,
  getLastPeriodNumForDay,
  isAllLessonsFinished,
} from '../lib/scheduleEngine';
