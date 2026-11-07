import { useMemo } from 'react'
import { DayOfWeek, Lesson, DAYS_LIST, DAYS_OF_WEEK_JP, getScheduleInfoForDay, getPeriodsForDay, getLastPeriodNumForDay } from '../../types/database'
import { PERIODS } from '../../lib/dateUtils'
import { getLessonColorClass, findLesson } from '../../lib/utils'
import { SmartLessonName } from '../ui/SmartLessonName'

interface WeeklyTimetableProps {
  lessons: Lesson[]
  todayKey: DayOfWeek | null
  currentPeriodNum: number
  getPersonalizedLessonName: (name: string) => string
}

export function WeeklyTimetable({
  lessons,
  todayKey,
  currentPeriodNum,
  getPersonalizedLessonName
}: WeeklyTimetableProps) {
  // 曜日ごとの時程情報を事前計算してキャッシュ
  const dayScheduleMap = useMemo(() => {
    const map = {} as Record<DayOfWeek, {
      periods: ReturnType<typeof getPeriodsForDay>
      scheduleInfo: ReturnType<typeof getScheduleInfoForDay>
      lastPeriodNum: number
    }>

    DAYS_LIST.forEach(day => {
      map[day] = {
        periods: getPeriodsForDay(day, lessons),
        scheduleInfo: getScheduleInfoForDay(day, lessons),
        lastPeriodNum: getLastPeriodNumForDay(day, lessons)
      }
    })
    return map
  }, [lessons])

  // 各曜日について、時限ごとの連続コマ情報を事前計算する
  const cellMergeMap = useMemo(() => {
    const map: Record<DayOfWeek, Record<number, { isMergedChild: boolean; rowSpan: number; periods: number[] }>> = {
      mon: {}, tue: {}, wed: {}, thu: {}, fri: {}, sat: {}
    }

    DAYS_LIST.forEach(day => {
      let pIdx = 0
      while (pIdx < PERIODS.length) {
        const startP = PERIODS[pIdx]
        const lesson = findLesson(lessons, day, startP.num)
        const lessonName = lesson ? getPersonalizedLessonName(lesson.lesson_name) : ''

        // 空きコマは連結しない
        if (!lessonName) {
          map[day][startP.num] = { isMergedChild: false, rowSpan: 1, periods: [startP.num] }
          pIdx++
          continue
        }

        // 後続で同一授業名が何コマ連続しているか判定
        let span = 1
        const mergedPeriods = [startP.num]
        while (pIdx + span < PERIODS.length) {
          const nextP = PERIODS[pIdx + span]
          const nextLesson = findLesson(lessons, day, nextP.num)
          const nextLessonName = nextLesson ? getPersonalizedLessonName(nextLesson.lesson_name) : ''
          if (nextLessonName === lessonName) {
            map[day][nextP.num] = { isMergedChild: true, rowSpan: 0, periods: [] }
            mergedPeriods.push(nextP.num)
            span++
          } else {
            break
          }
        }

        map[day][startP.num] = { isMergedChild: false, rowSpan: span, periods: mergedPeriods }
        pIdx += span
      }
    })

    return map
  }, [lessons, getPersonalizedLessonName])

  return (
    <div className="w-full h-full flex-1 min-h-0 flex flex-col overflow-x-auto overflow-y-hidden rounded-2xl border border-border bg-card/60 glass shadow-md animate-fade-in transition-all duration-300 ease-in-out touch-pan-x weekly-card-container">
      <div 
        role="table"
        aria-label="週間授業時間割"
        className="w-full h-full min-w-[580px] sm:min-w-[700px] grid relative"
        style={{
          gridTemplateColumns: `minmax(60px, 72px) repeat(${DAYS_LIST.length}, minmax(0, 1fr))`,
          gridTemplateRows: `40px repeat(${PERIODS.length}, minmax(0, 1fr))`
        }}
      >
        {/* === 行1: ヘッダー行 === */}
        {/* 左上セル (時限見出し・横スクロール時も左端固定) */}
        <div 
          role="columnheader"
          style={{ gridRow: 1, gridColumn: 1 }}
          className="sticky left-0 z-30 border-b border-r border-border bg-card/95 backdrop-blur-md flex items-center justify-center text-xs sm:text-sm text-muted-foreground font-bold shadow-xs"
        >
          時限
        </div>

        {/* 曜日ヘッダー (月〜金) */}
        {DAYS_LIST.map((day, dIdx) => {
          const isToday = todayKey !== null && day === todayKey
          const scheduleInfo = getScheduleInfoForDay(day, lessons)
          const badgeLabel = scheduleInfo.badgeLabel
          const isLastCol = dIdx === DAYS_LIST.length - 1

          return (
            <div
              key={day}
              role="columnheader"
              style={{ gridRow: 1, gridColumn: dIdx + 2 }}
              className={`border-b ${isLastCol ? '' : 'border-r'} border-border bg-secondary/30 flex items-center justify-center py-1 px-1 text-sm sm:text-base font-black ${
                isToday ? 'text-blue-600 dark:text-blue-200' : 'text-foreground'
              }`}
            >
              <div className="flex items-center gap-1.5 leading-none">
                <span>{DAYS_OF_WEEK_JP[day]}</span>
                {badgeLabel && (
                  <span className="text-xs sm:text-sm text-amber-600 dark:text-amber-400 font-bold opacity-90">
                    ({badgeLabel})
                  </span>
                )}
                {isToday && <span className="size-2 rounded-full bg-blue-500 shrink-0" aria-label="今日" />}
              </div>
            </div>
          )
        })}

        {/* === 行2〜8: 1限〜7限 の時限列ラベル (列1・横スクロール時も左端固定) === */}
        {PERIODS.map((p) => {
          const isCurrentTime = p.num === currentPeriodNum
          const gridRow = p.num + 1
          const isLastRow = p.num === PERIODS.length

          return (
            <div
              key={p.num}
              role="rowheader"
              style={{ gridRow, gridColumn: 1 }}
              className={`sticky left-0 z-20 border-r ${isLastRow ? '' : 'border-b'} border-border/80 bg-card/95 backdrop-blur-md flex flex-col items-center justify-center p-1 select-none transition-colors shadow-xs ${
                isCurrentTime ? 'bg-blue-500/10 dark:bg-blue-950/40 text-blue-600 dark:text-blue-300' : ''
              }`}
            >
              <span className={`text-base sm:text-lg md:text-xl font-black font-mono tabular-nums leading-none ${
                isCurrentTime ? 'text-blue-600 dark:text-blue-200' : 'text-foreground'
              }`}>
                {p.num}
              </span>
              <div className="flex flex-col items-center justify-center font-mono tabular-nums mt-1 leading-tight text-center">
                <span className="text-xs sm:text-sm text-muted-foreground font-semibold">{p.start}</span>
                <span className="text-xs text-muted-foreground/50 leading-none my-0.5 font-bold">~</span>
                <span className="text-xs sm:text-sm text-muted-foreground font-semibold">{p.end}</span>
              </div>
            </div>
          )
        })}

        {/* === 行2〜8: 各曜日の授業コマ (列2〜6) === */}
        {DAYS_LIST.map((day, dIdx) => {
          const colIndex = dIdx + 2
          const isLastCol = dIdx === DAYS_LIST.length - 1
          const dayData = dayScheduleMap[day]

          return PERIODS.map((p) => {
            const mergeInfo = cellMergeMap[day]?.[p.num]
            if (mergeInfo?.isMergedChild) {
              // 連続コマの子は親の span で覆われるため描画スキップ
              return null
            }

            const spanCount = mergeInfo?.rowSpan || 1
            const startRow = p.num + 1
            const isLastRow = p.num + spanCount - 1 === PERIODS.length
            const lesson = findLesson(lessons, day, p.num)
            const isToday = day === todayKey
            const isCurrentActive = isToday && (mergeInfo?.periods || [p.num]).includes(currentPeriodNum)
            const displayLessonName = lesson ? getPersonalizedLessonName(lesson.lesson_name) : ''
            const colorClass = lesson ? getLessonColorClass(displayLessonName) : ''

            const dayPeriods = dayData.periods
            const startPeriodInfo = dayPeriods.find(dp => dp.num === p.num)
            const endPeriodNum = p.num + spanCount - 1
            const endPeriodInfo = dayPeriods.find(dp => dp.num === endPeriodNum)
            const scheduleInfo = dayData.scheduleInfo
            const isNonStandard = scheduleInfo.type !== 'standard'

            const cellAriaLabel = `${DAYS_OF_WEEK_JP[day]}${p.num}限${spanCount > 1 ? `〜${p.num + spanCount - 1}限` : ''}: ${displayLessonName || '空きコマ'}`;

            return (
              <div
                key={`${day}-${p.num}`}
                role="cell"
                aria-label={cellAriaLabel}
                style={{
                  gridColumn: colIndex,
                  gridRow: `${startRow} / span ${spanCount}`
                }}
                className={`${isLastCol ? '' : 'border-r'} ${isLastRow ? '' : 'border-b'} border-border/50 p-1 sm:p-2 flex flex-col min-w-0 h-full`}
              >
                {lesson ? (
                  <div
                    className={`relative flex flex-col items-center justify-center w-full h-full min-w-0 py-1.5 sm:py-2.5 px-1 sm:px-2 ${colorClass} rounded-xl border shadow-xs transition-all duration-200 overflow-hidden ${
                      isCurrentActive
                        ? 'ring-2 ring-blue-500 dark:ring-blue-400 ring-offset-1 ring-offset-background border-blue-500/80 z-10 shadow-[0_0_12px_rgba(59,130,246,0.25)]'
                        : ''
                    }`}
                  >
                    {isNonStandard && startPeriodInfo && endPeriodInfo && (
                      <span className="text-xs sm:text-sm font-mono tabular-nums opacity-90 leading-none font-semibold select-none text-center tracking-tight mb-1">
                        {startPeriodInfo.start}-{endPeriodInfo.end}
                      </span>
                    )}
                    <SmartLessonName
                      name={displayLessonName}
                      spanCount={spanCount}
                      context="weekly"
                    />
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center w-full h-full rounded-xl bg-secondary/15 border border-dashed border-border/40 transition-colors">
                    {isNonStandard && startPeriodInfo && p.num <= dayData.lastPeriodNum && (
                      <span className="text-xs font-mono tabular-nums text-muted-foreground/80 leading-none mb-0.5 select-none font-semibold tracking-tight">
                        {startPeriodInfo.start}-{startPeriodInfo.end}
                      </span>
                    )}
                    <span className="text-muted-foreground/40 text-sm sm:text-base font-mono select-none">
                      -
                    </span>
                  </div>
                )}
              </div>
            )
          })
        })}
      </div>
    </div>
  )
}
