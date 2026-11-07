import { useState, useEffect } from 'react'
import { DayOfWeek, Lesson, getPeriodsForDay, isAllLessonsFinished } from '../types/database'
import { getJSTParts, getJSTDateString, timeToMinutes } from '../lib/dateUtils'

export function useTimetableTime(lessons: Lesson[], customTodayKey?: DayOfWeek) {
  const [currentTime, setCurrentTime] = useState(new Date())

  useEffect(() => {
    let timerId: ReturnType<typeof setTimeout> | null = null
    let intervalId: ReturnType<typeof setInterval> | null = null
    let isCleanedUp = false

    const updateTimeToNow = () => {
      setCurrentTime(new Date())
    }

    const scheduleTimer = () => {
      if (timerId) clearTimeout(timerId)
      if (intervalId) clearInterval(intervalId)

      const now = new Date()
      const seconds = now.getSeconds()
      const milliseconds = now.getMilliseconds()
      // 次の00秒（分頭）までのミリ秒数を計算（確実に次の00秒を跨ぐよう微小オフセット+50ms）
      const msUntilNextMinute = (60 - seconds) * 1000 - milliseconds + 50
      const delay = Math.max(100, Math.min(60050, msUntilNextMinute))

      timerId = setTimeout(() => {
        if (isCleanedUp) return
        updateTimeToNow()

        // 最初の分頭同期完了後は、60秒（60000ms）ごとに定期タイマーを設定
        intervalId = setInterval(() => {
          if (isCleanedUp) return
          updateTimeToNow()
        }, 60000)
      }, delay)
    }

    // 初回スケジュール設定
    scheduleTimer()

    // タブ復帰時にも即座に現在時刻へ同期し、次の00秒へ再スケジュール
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        updateTimeToNow()
        scheduleTimer()
      }
    }
    document.addEventListener('visibilitychange', handleVisibilityChange)

    return () => {
      isCleanedUp = true
      if (timerId) clearTimeout(timerId)
      if (intervalId) clearInterval(intervalId)
      document.removeEventListener('visibilitychange', handleVisibilityChange)
    }
  }, [])

  const { day: jstDay } = getJSTParts(currentTime)
  // 土曜日に授業が登録されているか判定
  const hasSaturdayLessons = lessons.some(l => l.day_of_week === 'sat' && l.period > 0 && Boolean(l.lesson_name?.trim()))

  // 実際のカレンダー上の学校曜日キー（日曜日は平日時間割の「今日」ではないため null。土曜授業なしの土曜も null）
  let calculatedTodayKey: DayOfWeek | null = null
  if (jstDay >= 1 && jstDay <= 5) {
    calculatedTodayKey = (['mon', 'tue', 'wed', 'thu', 'fri'][jstDay - 1]) as DayOfWeek
  } else if (jstDay === 6 && hasSaturdayLessons) {
    calculatedTodayKey = 'sat'
  }

  const todayKey: DayOfWeek | null = customTodayKey ?? calculatedTodayKey
  const currentDateStr = getJSTDateString(currentTime)

  // 現在の時限を判定（日曜や授業のない日、または終了時刻に達した際は -1）
  const getCurrentPeriodNum = (): number => {
    if (!todayKey) return -1
    const { hour: h, minute: m } = getJSTParts(currentTime)
    const currentMinutes = h * 60 + m

    const todayPeriods = getPeriodsForDay(todayKey, lessons)
    for (const p of todayPeriods) {
      if (currentMinutes >= timeToMinutes(p.start) && currentMinutes < timeToMinutes(p.end)) {
        return p.num
      }
    }
    return -1
  }

  const currentPeriodNum = getCurrentPeriodNum()
  
  // 今日の授業がすでにすべて終了しているかどうかの判定（休日・日曜日は終了扱い）
  const isAllLessonsFinishedOfToday = todayKey ? isAllLessonsFinished(todayKey, lessons, currentTime) : true

  // 動的な現在の時限ID（授業終了後または休日は -1 とする）
  const effectiveCurrentPeriodNum = isAllLessonsFinishedOfToday ? -1 : currentPeriodNum

  // 時計のフォーマット (日本時間に統一)
  const formattedTime = currentTime.toLocaleTimeString('ja-JP', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: 'Asia/Tokyo'
  })

  const formattedDate = currentTime.toLocaleDateString('ja-JP', {
    month: 'long',
    day: 'numeric',
    weekday: 'short',
    timeZone: 'Asia/Tokyo'
  })

  // 現在時限の進捗率 (0〜100%) と残り分数（0分の場合は終了としてnull）
  const getActivePeriodStats = (): { progress: number; remainingMinutes: number } | null => {
    if (!todayKey || currentPeriodNum === -1) return null
    const { hour: h, minute: m } = getJSTParts(currentTime)
    const currentMinutes = h * 60 + m
    const todayPeriods = getPeriodsForDay(todayKey, lessons)
    const p = todayPeriods.find(item => item.num === currentPeriodNum)
    if (!p) return null

    const startM = timeToMinutes(p.start)
    const endM = timeToMinutes(p.end)
    const totalM = endM - startM
    if (totalM <= 0) return null

    const remainingMinutes = endM - currentMinutes
    if (remainingMinutes <= 0) return null

    const elapsed = Math.max(0, currentMinutes - startM)
    const progress = Math.min(100, Math.max(0, Math.round((elapsed / totalM) * 100)))

    return { progress, remainingMinutes }
  }

  const activeStats = getActivePeriodStats()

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
    remainingMinutes: activeStats?.remainingMinutes ?? null
  }
}
