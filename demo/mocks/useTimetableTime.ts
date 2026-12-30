import { useState, useEffect, useMemo } from 'react';
import {
  DayOfWeek,
  Lesson,
  getPeriodsForDay,
  isAllLessonsFinished,
} from '../../src/types/database';
import { getActiveLessonRange, getNextLessonInfo } from '../../src/lib/scheduleEngine';
import {
  getJSTParts,
  getJSTDateString,
  timeToMinutes,
  hasSaturdayLessons,
} from '../../src/lib/dateUtils';
import { getDemoDate, subscribeDemoStore } from '../demoStore';

const jstDateDisplayFormatter = new Intl.DateTimeFormat('ja-JP', {
  month: 'long',
  day: 'numeric',
  weekday: 'short',
  timeZone: 'Asia/Tokyo',
});

export function useCurrentMinute(enabled: boolean = true): Date {
  const [currentTime, setCurrentTime] = useState(() => getDemoDate(new Date()));

  useEffect(() => {
    if (!enabled) return;

    const unsubscribe = subscribeDemoStore(() => {
      setCurrentTime(getDemoDate(new Date()));
    });

    const intervalId = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        setCurrentTime(getDemoDate(new Date()));
      }
    }, 30_000);

    return () => {
      unsubscribe();
      window.clearInterval(intervalId);
    };
  }, [enabled]);

  return currentTime;
}

export function useTimetableTime(
  lessons: Lesson[],
  customTodayKey?: DayOfWeek | null,
  externalCurrentTime?: Date,
) {
  const internalCurrentTime = useCurrentMinute(!externalCurrentTime);
  const currentTime = externalCurrentTime ?? internalCurrentTime;
  const minuteBucket = Math.floor(currentTime.getTime() / 60000);

  return useMemo(() => {
    const jst = getJSTParts(currentTime);
    const currentMinutes = jst.hour * 60 + jst.minute;
    const hasSat = hasSaturdayLessons(lessons);

    let calculatedTodayKey: DayOfWeek | null = null;
    if (jst.day >= 1 && jst.day <= 5) {
      calculatedTodayKey = ['mon', 'tue', 'wed', 'thu', 'fri'][jst.day - 1] as DayOfWeek;
    } else if (jst.day === 6 && hasSat) {
      calculatedTodayKey = 'sat';
    }

    const todayKey: DayOfWeek | null =
      customTodayKey !== undefined ? customTodayKey : calculatedTodayKey;
    const currentDateStr = getJSTDateString(currentTime);

    const todayPeriods = todayKey ? getPeriodsForDay(todayKey, lessons) : [];

    let currentPeriodNum = -1;
    if (todayKey) {
      for (const p of todayPeriods) {
        if (currentMinutes >= timeToMinutes(p.start) && currentMinutes < timeToMinutes(p.end)) {
          currentPeriodNum = p.num;
          break;
        }
      }
    }

    const isAllLessonsFinishedOfToday = todayKey
      ? isAllLessonsFinished(todayKey, lessons, currentTime)
      : true;

    const effectiveCurrentPeriodNum = isAllLessonsFinishedOfToday ? -1 : currentPeriodNum;

    const formattedTime = `${String(jst.hour).padStart(2, '0')}:${String(jst.minute).padStart(2, '0')}`;
    const formattedDate = jstDateDisplayFormatter.format(currentTime);

    let activeStats: { progress: number; remainingMinutes: number } | null = null;
    if (todayKey && effectiveCurrentPeriodNum !== -1) {
      const activeLessonRecord = lessons.find(
        (l) =>
          l.day_of_week === todayKey &&
          l.period === effectiveCurrentPeriodNum &&
          Boolean(l.lesson_name?.trim()),
      );
      if (activeLessonRecord) {
        const p = todayPeriods.find((item) => item.num === effectiveCurrentPeriodNum);
        if (p) {
          const startM = timeToMinutes(p.start);
          const endM = timeToMinutes(p.end);
          const totalM = endM - startM;
          const remainingMinutes = endM - currentMinutes;
          if (totalM > 0 && remainingMinutes > 0) {
            const elapsed = Math.max(0, currentMinutes - startM);
            const progress = Math.min(100, Math.max(0, Math.round((elapsed / totalM) * 100)));
            activeStats = { progress, remainingMinutes };
          }
        }
      }
    }

    const activeLessonRange =
      todayKey && effectiveCurrentPeriodNum !== -1
        ? getActiveLessonRange(todayKey, lessons, effectiveCurrentPeriodNum)
        : null;

    const nextLessonInfo =
      todayKey && !isAllLessonsFinishedOfToday
        ? getNextLessonInfo(todayKey, lessons, currentTime)
        : null;

    return {
      currentTime,
      todayKey,
      currentPeriodNum,
      effectiveCurrentPeriodNum,
      isAllLessonsFinishedOfToday,
      formattedTime,
      formattedDate,
      currentDateStr,
      activePeriodProgress: activeStats?.progress ?? null,
      remainingMinutes: activeStats?.remainingMinutes ?? null,
      activeLessonRange,
      nextLessonInfo,
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lessons, customTodayKey, minuteBucket]);
}
