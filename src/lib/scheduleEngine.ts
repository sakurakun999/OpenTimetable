import { SITE_CONFIG } from '../config/site';
import type {
  Lesson,
  DayOfWeek,
  PeriodTimeInfo,
  SpecialScheduleConfig,
  ScheduleDayInfo,
} from '../types/database';
import { getJSTParts, timeToMinutes } from './dateUtils';

const HH_MM_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;
const PURE_INTEGER_PATTERN = /^\d+$/;

const {
  defaultStartTime,
  defaultLessonMinutes,
  defaultBreakMinutes,
  defaultLunchBreakMinutes,
  lunchAfterPeriod,
  maxPeriods,
} = SITE_CONFIG.schedule;

export function isValidTimeString(timeStr: string): boolean {
  return HH_MM_PATTERN.test(timeStr);
}

export function addMinutesToTime(timeStr: string, minutesToAdd: number): string {
  if (!isValidTimeString(timeStr) || !Number.isFinite(minutesToAdd)) {
    return defaultStartTime;
  }
  const [h, m] = timeStr.split(':').map(Number);
  const rawMinutes = h * 60 + m + Math.trunc(minutesToAdd);
  const normalized = ((rawMinutes % 1440) + 1440) % 1440;
  const newH = Math.floor(normalized / 60);
  const newM = normalized % 60;
  return `${String(newH).padStart(2, '0')}:${String(newM).padStart(2, '0')}`;
}

export function calculateUniformPeriods(
  lessonMinutes: number,
  breakMinutes: number = defaultBreakMinutes,
  lunchBreakMinutes: number = defaultLunchBreakMinutes,
  startTime: string = defaultStartTime,
): PeriodTimeInfo[] {
  const periods: PeriodTimeInfo[] = [];
  let currentStart = startTime;

  for (let num = 1; num <= maxPeriods; num++) {
    const end = addMinutesToTime(currentStart, lessonMinutes);
    periods.push({ num, start: currentStart, end });

    if (num === lunchAfterPeriod) {
      currentStart = addMinutesToTime(end, lunchBreakMinutes);
    } else {
      currentStart = addMinutesToTime(end, breakMinutes);
    }
  }

  return periods;
}

export const STANDARD_PERIODS_50: PeriodTimeInfo[] = calculateUniformPeriods(defaultLessonMinutes);
export const STANDARD_PERIODS_45: PeriodTimeInfo[] = calculateUniformPeriods(45);
export const STANDARD_PERIODS_40: PeriodTimeInfo[] = calculateUniformPeriods(40);

export const getScheduleInfoForDay = (day: string, lessons: Lesson[]): ScheduleDayInfo => {
  const durationRecord = lessons.find((l) => l.day_of_week === day && l.period === 0);
  if (!durationRecord || !durationRecord.lesson_name || durationRecord.lesson_name.trim() === '') {
    return {
      type: 'standard',
      badgeLabel: null,
      fullLabel: '通常時程',
      duration: defaultLessonMinutes,
      periods: STANDARD_PERIODS_50,
    };
  }

  const raw = durationRecord.lesson_name.trim();

  if (raw.startsWith('{')) {
    try {
      const parsed: SpecialScheduleConfig = JSON.parse(raw);
      if (parsed.type === 'custom' && Array.isArray(parsed.periods) && parsed.periods.length > 0) {
        const validPeriods = parsed.periods
          .filter(
            (p): p is PeriodTimeInfo =>
              Boolean(p) &&
              Number.isInteger(p.num) &&
              p.num >= 1 &&
              p.num <= maxPeriods &&
              typeof p.start === 'string' &&
              typeof p.end === 'string' &&
              isValidTimeString(p.start) &&
              isValidTimeString(p.end) &&
              timeToMinutes(p.end) > timeToMinutes(p.start),
          )
          .sort((a, b) => a.num - b.num);
        if (validPeriods.length > 0) {
          const firstDur = Math.max(
            10,
            timeToMinutes(validPeriods[0].end) - timeToMinutes(validPeriods[0].start),
          );
          return {
            type: 'special',
            badgeLabel: '特別',
            fullLabel: '特別時程',
            duration: firstDur,
            periods: validPeriods,
          };
        }
      }
      if (
        parsed.type === 'uniform' &&
        typeof parsed.duration === 'number' &&
        Number.isFinite(parsed.duration) &&
        parsed.duration >= 10 &&
        parsed.duration <= 180
      ) {
        const breakMin =
          typeof parsed.breakMinutes === 'number' &&
          Number.isFinite(parsed.breakMinutes) &&
          parsed.breakMinutes >= 0 &&
          parsed.breakMinutes <= 120
            ? parsed.breakMinutes
            : defaultBreakMinutes;
        const lunchMin =
          typeof parsed.lunchBreakMinutes === 'number' &&
          Number.isFinite(parsed.lunchBreakMinutes) &&
          parsed.lunchBreakMinutes >= 0 &&
          parsed.lunchBreakMinutes <= 180
            ? parsed.lunchBreakMinutes
            : defaultLunchBreakMinutes;
        const startT =
          typeof parsed.startTime === 'string' && isValidTimeString(parsed.startTime)
            ? parsed.startTime
            : defaultStartTime;
        const uniformPeriods = calculateUniformPeriods(parsed.duration, breakMin, lunchMin, startT);
        return {
          type: 'special',
          badgeLabel: '特別',
          fullLabel: '特別時程',
          duration: parsed.duration,
          periods: uniformPeriods,
        };
      }
    } catch {
      // JSONパース失敗時はフォールバック
    }
  }

  const durNum = PURE_INTEGER_PATTERN.test(raw) ? parseInt(raw, 10) : NaN;
  if (durNum === 45 && defaultLessonMinutes !== 45) {
    return {
      type: 'shortened_45',
      badgeLabel: '45分',
      fullLabel: '45分時程',
      duration: 45,
      periods: STANDARD_PERIODS_45,
    };
  }
  if (durNum === 40 && defaultLessonMinutes !== 40) {
    return {
      type: 'shortened_40',
      badgeLabel: '40分',
      fullLabel: '40分時程',
      duration: 40,
      periods: STANDARD_PERIODS_40,
    };
  }
  if (durNum === defaultLessonMinutes || isNaN(durNum) || durNum < 10 || durNum > 180) {
    return {
      type: 'standard',
      badgeLabel: null,
      fullLabel: '通常時程',
      duration: defaultLessonMinutes,
      periods: STANDARD_PERIODS_50,
    };
  }

  const customUniform = calculateUniformPeriods(durNum);
  return {
    type: 'special',
    badgeLabel: '特別',
    fullLabel: '特別時程',
    duration: durNum,
    periods: customUniform,
  };
};

export const getLessonDurationForDay = (day: string, lessons: Lesson[]): number => {
  return getScheduleInfoForDay(day, lessons).duration;
};

export const getPeriodsForDay = (day: string, lessons: Lesson[]): PeriodTimeInfo[] => {
  return getScheduleInfoForDay(day, lessons).periods;
};

export function getLastPeriodNumForDay(day: DayOfWeek, lessons: Lesson[]): number {
  const activePeriods = lessons
    .filter((l) => l.day_of_week === day && l.period > 0 && l.lesson_name && l.lesson_name.trim() !== '')
    .map((l) => l.period);
  return activePeriods.length > 0 ? Math.max(...activePeriods) : 0;
}

export function isAllLessonsFinished(day: DayOfWeek, lessons: Lesson[], currentTime: Date): boolean {
  const lastPeriodNum = getLastPeriodNumForDay(day, lessons);
  if (lastPeriodNum === 0) return true;

  const periods = getPeriodsForDay(day, lessons);
  const lastPeriodInfo = periods.find((p) => p.num === lastPeriodNum);
  if (!lastPeriodInfo) return true;

  const { hour, minute } = getJSTParts(currentTime);
  const currentMinutes = hour * 60 + minute;
  const lastLessonEndMinutes = timeToMinutes(lastPeriodInfo.end);

  return currentMinutes >= lastLessonEndMinutes;
}

export interface LessonRangeInfo {
  startPeriod: number;
  endPeriod: number;
  start: string;
  end: string;
  lesson: Lesson;
}

export interface NextLessonInfo extends LessonRangeInfo {
  minutesUntilStart: number;
}

export function getActiveLessonRange(
  day: DayOfWeek,
  lessons: Lesson[],
  currentPeriodNum: number,
  normalizeName?: (name: string) => string,
): LessonRangeInfo | null {
  if (currentPeriodNum < 1) return null;
  const periods = getPeriodsForDay(day, lessons);
  const currentIdx = periods.findIndex((p) => p.num === currentPeriodNum);
  if (currentIdx === -1) return null;

  const getLessonAt = (num: number) =>
    lessons.find((l) => l.day_of_week === day && l.period === num && Boolean(l.lesson_name?.trim()));

  const currentLesson = getLessonAt(currentPeriodNum);
  if (!currentLesson) return null;

  const keyName = (l: Lesson) => (normalizeName ? normalizeName(l.lesson_name) : l.lesson_name.trim());
  const targetName = keyName(currentLesson);

  let startIdx = currentIdx;
  while (startIdx > 0) {
    if (periods[startIdx - 1].num !== periods[startIdx].num - 1) break;
    const prevLesson = getLessonAt(periods[startIdx - 1].num);
    if (prevLesson && keyName(prevLesson) === targetName) {
      startIdx--;
    } else {
      break;
    }
  }

  let endIdx = currentIdx;
  while (endIdx < periods.length - 1) {
    if (periods[endIdx + 1].num !== periods[endIdx].num + 1) break;
    const nextLesson = getLessonAt(periods[endIdx + 1].num);
    if (nextLesson && keyName(nextLesson) === targetName) {
      endIdx++;
    } else {
      break;
    }
  }

  return {
    startPeriod: periods[startIdx].num,
    endPeriod: periods[endIdx].num,
    start: periods[startIdx].start,
    end: periods[endIdx].end,
    lesson: currentLesson,
  };
}

export function getNextLessonInfo(
  day: DayOfWeek,
  lessons: Lesson[],
  currentTime: Date,
  normalizeName?: (name: string) => string,
): NextLessonInfo | null {
  const periods = getPeriodsForDay(day, lessons);
  const { hour, minute } = getJSTParts(currentTime);
  const currentMinutes = hour * 60 + minute;

  const getLessonAt = (num: number) =>
    lessons.find((l) => l.day_of_week === day && l.period === num && Boolean(l.lesson_name?.trim()));

  for (let i = 0; i < periods.length; i++) {
    const p = periods[i];
    const startM = timeToMinutes(p.start);
    if (startM <= currentMinutes) continue;

    const lesson = getLessonAt(p.num);
    if (!lesson) continue;

    const keyName = (l: Lesson) => (normalizeName ? normalizeName(l.lesson_name) : l.lesson_name.trim());
    const targetName = keyName(lesson);

    let endIdx = i;
    while (endIdx < periods.length - 1) {
      if (periods[endIdx + 1].num !== periods[endIdx].num + 1) break;
      const nextLesson = getLessonAt(periods[endIdx + 1].num);
      if (nextLesson && keyName(nextLesson) === targetName) {
        endIdx++;
      } else {
        break;
      }
    }

    return {
      startPeriod: p.num,
      endPeriod: periods[endIdx].num,
      start: p.start,
      end: periods[endIdx].end,
      lesson,
      minutesUntilStart: startM - currentMinutes,
    };
  }

  return null;
}
