import type {
  Lesson,
  DayOfWeek,
  PeriodTimeInfo,
  SpecialScheduleConfig,
  ScheduleDayInfo
} from '../types/database'

/**
 * HH:mm 形式の時刻文字列に指定した分数を加算
 */
export function addMinutesToTime(timeStr: string, minutesToAdd: number): string {
  const [h, m] = timeStr.split(':').map(Number);
  const totalMinutes = h * 60 + m + minutesToAdd;
  const newH = Math.floor(totalMinutes / 60) % 24;
  const newM = totalMinutes % 60;
  return `${String(newH).padStart(2, '0')}:${String(newM).padStart(2, '0')}`;
}

/**
 * 任意の授業分数および休憩時間から1〜7限のタイムラインを自動算出
 */
export function calculateUniformPeriods(
  lessonMinutes: number,
  breakMinutes: number = 10,
  lunchBreakMinutes: number = 45,
  startTime: string = '08:40'
): PeriodTimeInfo[] {
  const periods: PeriodTimeInfo[] = [];
  let currentStart = startTime;

  for (let num = 1; num <= 7; num++) {
    const end = addMinutesToTime(currentStart, lessonMinutes);
    periods.push({ num, start: currentStart, end });

    // 次の時限の開始時刻を計算
    if (num === 4) {
      // 4限後は昼休み
      currentStart = addMinutesToTime(end, lunchBreakMinutes);
    } else {
      currentStart = addMinutesToTime(end, breakMinutes);
    }
  }

  return periods;
}

/**
 * 標準の時程タイムライン（50分 / 45分 / 40分）
 */
export const STANDARD_PERIODS_50: PeriodTimeInfo[] = [
  { num: 1, start: '08:40', end: '09:30' },
  { num: 2, start: '09:40', end: '10:30' },
  { num: 3, start: '10:40', end: '11:30' },
  { num: 4, start: '11:40', end: '12:30' },
  { num: 5, start: '13:15', end: '14:05' },
  { num: 6, start: '14:15', end: '15:05' },
  { num: 7, start: '15:15', end: '16:05' }
];

export const STANDARD_PERIODS_45: PeriodTimeInfo[] = [
  { num: 1, start: '08:40', end: '09:25' },
  { num: 2, start: '09:35', end: '10:20' },
  { num: 3, start: '10:30', end: '11:15' },
  { num: 4, start: '11:25', end: '12:10' },
  { num: 5, start: '12:55', end: '13:40' },
  { num: 6, start: '13:50', end: '14:35' },
  { num: 7, start: '14:45', end: '15:30' }
];

export const STANDARD_PERIODS_40: PeriodTimeInfo[] = [
  { num: 1, start: '08:40', end: '09:20' },
  { num: 2, start: '09:30', end: '10:10' },
  { num: 3, start: '10:20', end: '11:00' },
  { num: 4, start: '11:10', end: '11:50' },
  { num: 5, start: '12:35', end: '13:15' },
  { num: 6, start: '13:25', end: '14:05' },
  { num: 7, start: '14:15', end: '14:55' }
];

/**
 * 指定した曜日の時程設定（通常/45分/40分/特別）の完全な情報を取得
 */
export const getScheduleInfoForDay = (day: string, lessons: Lesson[]): ScheduleDayInfo => {
  const durationRecord = lessons.find(l => l.day_of_week === day && l.period === 0);
  if (!durationRecord || !durationRecord.lesson_name || durationRecord.lesson_name.trim() === '') {
    return {
      type: 'standard',
      badgeLabel: null,
      fullLabel: '通常時程',
      duration: 50,
      periods: STANDARD_PERIODS_50
    };
  }

  const raw = durationRecord.lesson_name.trim();

  // 1. JSON 形式（特別時程）の場合
  if (raw.startsWith('{')) {
    try {
      const parsed: SpecialScheduleConfig = JSON.parse(raw);
      if (parsed.type === 'custom' && parsed.periods && parsed.periods.length > 0) {
        // 時限ごとのカスタム
        const firstDur = parsed.periods[0] ? Math.max(10, (parseInt(parsed.periods[0].end.split(':')[0]) * 60 + parseInt(parsed.periods[0].end.split(':')[1])) - (parseInt(parsed.periods[0].start.split(':')[0]) * 60 + parseInt(parsed.periods[0].start.split(':')[1]))) : 50;
        return {
          type: 'special',
          badgeLabel: '特別',
          fullLabel: '特別時程',
          duration: firstDur,
          periods: parsed.periods
        };
      }
      if (parsed.type === 'uniform' && parsed.duration) {
        // 任意分数の一括時程
        const uniformPeriods = calculateUniformPeriods(
          parsed.duration,
          parsed.breakMinutes ?? 10,
          parsed.lunchBreakMinutes ?? 45,
          parsed.startTime ?? '08:40'
        );
        return {
          type: 'special',
          badgeLabel: '特別',
          fullLabel: '特別時程',
          duration: parsed.duration,
          periods: uniformPeriods
        };
      }
    } catch {
      // JSONパース失敗時はフォールバック
    }
  }

  // 2. 数値の場合
  const durNum = parseInt(raw, 10);
  if (durNum === 45) {
    return {
      type: 'shortened_45',
      badgeLabel: '45分',
      fullLabel: '45分時程',
      duration: 45,
      periods: STANDARD_PERIODS_45
    };
  }
  if (durNum === 40) {
    return {
      type: 'shortened_40',
      badgeLabel: '40分',
      fullLabel: '40分時程',
      duration: 40,
      periods: STANDARD_PERIODS_40
    };
  }
  if (durNum === 50 || isNaN(durNum)) {
    return {
      type: 'standard',
      badgeLabel: null,
      fullLabel: '通常時程',
      duration: 50,
      periods: STANDARD_PERIODS_50
    };
  }

  // それ以外の任意の分数（例: 35分、48分など）
  const customUniform = calculateUniformPeriods(durNum);
  return {
    type: 'special',
    badgeLabel: '特別',
    fullLabel: '特別時程',
    duration: durNum,
    periods: customUniform
  };
};

export const getLessonDurationForDay = (day: string, lessons: Lesson[]): number => {
  return getScheduleInfoForDay(day, lessons).duration;
};

export const getPeriodsForDay = (day: string, lessons: Lesson[]): PeriodTimeInfo[] => {
  return getScheduleInfoForDay(day, lessons).periods;
};

/**
 * 指定した曜日に登録されている最後の授業の時限（1〜7）を取得
 * 授業が1つも登録されていない場合は 0 を返却
 */
export function getLastPeriodNumForDay(day: DayOfWeek, lessons: Lesson[]): number {
  const activePeriods = lessons
    .filter(l => l.day_of_week === day && l.period > 0 && l.lesson_name && l.lesson_name.trim() !== '')
    .map(l => l.period);
  return activePeriods.length > 0 ? Math.max(...activePeriods) : 0;
}

/**
 * 今日のすべての授業が終了しているか判定
 */
export function isAllLessonsFinished(day: DayOfWeek, lessons: Lesson[], currentTime: Date): boolean {
  const lastPeriodNum = getLastPeriodNumForDay(day, lessons);
  if (lastPeriodNum === 0) return true; // 授業がない場合は終了

  const periods = getPeriodsForDay(day, lessons);
  const lastPeriodInfo = periods.find(p => p.num === lastPeriodNum);
  if (!lastPeriodInfo) return true;

  // 時・分を分換算して比較
  const formatter = new Intl.DateTimeFormat('ja-JP', {
    hour: 'numeric',
    minute: 'numeric',
    hour12: false,
    timeZone: 'Asia/Tokyo'
  });
  const parts = formatter.formatToParts(currentTime);
  const hour = parseInt(parts.find(p => p.type === 'hour')?.value || '0', 10);
  const minute = parseInt(parts.find(p => p.type === 'minute')?.value || '0', 10);
  const currentMinutes = hour * 60 + minute;

  const [endH, endM] = lastPeriodInfo.end.split(':').map(Number);
  const lastLessonEndMinutes = endH * 60 + endM;

  return currentMinutes >= lastLessonEndMinutes;
}
