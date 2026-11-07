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

export interface SyncAuditLog {
  id: string;
  status: 'success' | 'failed' | 'blocked';
  week_type: WeekType | null;
  lessons_count: number;
  client_ip: string | null;
  user_agent: string | null;
  error_message: string | null;
  created_at: string;
}

export const DAYS_OF_WEEK_JP: Record<DayOfWeek, string> = {
  mon: '月曜日',
  tue: '火曜日',
  wed: '水曜日',
  thu: '木曜日',
  fri: '金曜日',
  sat: '土曜日'
};

export const DAYS_SHORT_JP: Record<DayOfWeek, string> = {
  mon: '月',
  tue: '火',
  wed: '水',
  thu: '木',
  fri: '金',
  sat: '土'
};

export const DAYS_LIST: DayOfWeek[] = ['mon', 'tue', 'wed', 'thu', 'fri'];

// オープンソース標準のサンプル時間割データ
export const DEFAULT_LESSONS: Lesson[] = [
  // 1限
  { day_of_week: 'mon', period: 1, lesson_name: '現代国語' },
  { day_of_week: 'tue', period: 1, lesson_name: '数学I' },
  { day_of_week: 'wed', period: 1, lesson_name: 'コミュニケーション英語' },
  { day_of_week: 'thu', period: 1, lesson_name: '物理基礎' },
  { day_of_week: 'fri', period: 1, lesson_name: '公共' },
  // 2限
  { day_of_week: 'mon', period: 2, lesson_name: '数学I' },
  { day_of_week: 'tue', period: 2, lesson_name: 'コミュニケーション英語' },
  { day_of_week: 'wed', period: 2, lesson_name: '情報I' },
  { day_of_week: 'thu', period: 2, lesson_name: '現代国語' },
  { day_of_week: 'fri', period: 2, lesson_name: '保健体育' },
  // 3限
  { day_of_week: 'mon', period: 3, lesson_name: '地理総合' },
  { day_of_week: 'tue', period: 3, lesson_name: '日本史\n世界史' },
  { day_of_week: 'wed', period: 3, lesson_name: '化学基礎\n生物基礎' },
  { day_of_week: 'thu', period: 3, lesson_name: '数学A' },
  { day_of_week: 'fri', period: 3, lesson_name: '英語表現' },
  // 4限
  { day_of_week: 'mon', period: 4, lesson_name: '英語表現' },
  { day_of_week: 'tue', period: 4, lesson_name: '言語文化' },
  { day_of_week: 'wed', period: 4, lesson_name: '数学A' },
  { day_of_week: 'thu', period: 4, lesson_name: '日本史\n世界史' },
  { day_of_week: 'fri', period: 4, lesson_name: '化学基礎\n生物基礎' },
  // 5限
  { day_of_week: 'mon', period: 5, lesson_name: '化学基礎' },
  { day_of_week: 'tue', period: 5, lesson_name: '地理総合' },
  { day_of_week: 'wed', period: 5, lesson_name: '美術I\n音楽I' },
  { day_of_week: 'thu', period: 5, lesson_name: '保健体育' },
  { day_of_week: 'fri', period: 5, lesson_name: '言語文化' },
  // 6限
  { day_of_week: 'mon', period: 6, lesson_name: '保健体育' },
  { day_of_week: 'tue', period: 6, lesson_name: '現代国語' },
  { day_of_week: 'wed', period: 6, lesson_name: '総合的な探究' },
  { day_of_week: 'thu', period: 6, lesson_name: '情報I' },
  { day_of_week: 'fri', period: 6, lesson_name: 'LHR' },
  // 7限
  { day_of_week: 'mon', period: 7, lesson_name: '数学A' },
  { day_of_week: 'tue', period: 7, lesson_name: '自習・補習' },
  { day_of_week: 'thu', period: 7, lesson_name: '総合的な探究' }
];

export interface UserSettings {
  track: 'humanities' | 'sciences' | 'none';
  subTrack?: 'world_history' | 'japanese_history' | 'physics' | 'biology';
  agreedToTerms: boolean;
  designMode?: 'default' | 'warm_cute';
}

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

// 時程エンジンの再エクスポート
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
  isAllLessonsFinished
} from '../lib/scheduleEngine';
