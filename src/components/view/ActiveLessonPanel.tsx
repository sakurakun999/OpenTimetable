import { DayOfWeek, Lesson, getScheduleInfoForDay, getPeriodsForDay } from '../../types/database'
import { SmartLessonName } from '../ui/SmartLessonName'

interface ActiveLessonPanelProps {
  formattedDate: string
  formattedTime: string
  todayKey: DayOfWeek | null
  lessons: Lesson[]
  activeLesson: Lesson | undefined
  currentPeriodNum: number
  isAllLessonsFinishedOfToday: boolean
  getPersonalizedLessonName: (name: string) => string
  activePeriodProgress?: number | null
  remainingMinutes?: number | null
}

export function ActiveLessonPanel({
  formattedDate,
  formattedTime,
  todayKey,
  lessons,
  activeLesson,
  currentPeriodNum,
  isAllLessonsFinishedOfToday,
  getPersonalizedLessonName,
  activePeriodProgress,
  remainingMinutes
}: ActiveLessonPanelProps) {
  const scheduleInfo = todayKey ? getScheduleInfoForDay(todayKey, lessons) : null

  return (
    <div className="rounded-2xl border border-border bg-card/75 glass p-3 sm:p-4 shadow-sm relative overflow-hidden flex flex-col justify-between shrink-0 animate-fade-in transition-all active-lesson-container">
      <div className="flex items-center justify-between gap-3.5 w-full">
        {/* 左側: 日付・時計・特別時程 */}
        <div className="min-w-0 flex-1 flex flex-col items-start justify-center">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-muted-foreground text-xs sm:text-sm font-bold tracking-normal truncate">
              {formattedDate}
            </span>
            {scheduleInfo && scheduleInfo.type !== 'standard' && (
              <span className="text-xs px-2 py-0.5 rounded-md bg-amber-500/15 text-amber-800 dark:text-amber-200 font-bold border border-amber-500/25 tabular-nums shrink-0">
                {scheduleInfo.badgeLabel || scheduleInfo.fullLabel}
              </span>
            )}
          </div>
          <div className="text-3xl sm:text-4xl md:text-5xl font-black font-sans tabular-nums tracking-tight text-foreground select-none leading-none mt-2.5 mb-1 sm:mt-3 sm:mb-1.5">
            {formattedTime}
          </div>
        </div>
        
        {/* 右側: 現在の授業情報 */}
        <div 
          aria-live="polite"
          aria-atomic="true"
          className="shrink-0 text-right pl-3.5 sm:pl-6 border-l border-border/60 min-w-0 max-w-[58%] sm:max-w-none"
        >
          <div className="flex items-center justify-end gap-1.5 mb-1 sm:mb-1.5">
            <span className="text-xs text-muted-foreground font-bold tracking-wider block leading-none">
              現在の授業
            </span>
            {remainingMinutes !== null && remainingMinutes !== undefined && (
              <span className="text-xs font-mono font-bold px-1.5 py-0.5 rounded bg-blue-500/15 text-blue-700 dark:text-blue-300 border border-blue-500/20 tabular-nums">
                残り{remainingMinutes}分
              </span>
            )}
          </div>
          {activeLesson ? (
            <div className="mt-1 leading-tight">
              <SmartLessonName
                name={getPersonalizedLessonName(activeLesson.lesson_name)}
                context="panel"
                className="text-right"
                containerClassName="items-end my-0"
              />
              <div className="text-xs sm:text-sm md:text-base text-blue-600 dark:text-blue-300 font-mono tabular-nums font-bold mt-0.5 whitespace-nowrap">
                {currentPeriodNum}限 ({(() => {
                  if (!todayKey) return ''
                  const todayPeriods = getPeriodsForDay(todayKey, lessons)
                  const p = todayPeriods.find(p => p.num === currentPeriodNum)
                  return p ? `${p.start}〜${p.end}` : ''
                })()})
              </div>
            </div>
          ) : (
            <div className="text-muted-foreground text-sm sm:text-base font-bold mt-1 truncate">
              {todayKey === null ? '休校日（休日）' : isAllLessonsFinishedOfToday ? '本日の授業終了' : '授業時間外'}
            </div>
          )}
        </div>
      </div>

      {/* 授業進行スリムプログレスバー（授業中のみ表示） */}
      {activePeriodProgress !== null && activePeriodProgress !== undefined && (
        <div 
          role="progressbar" 
          aria-valuenow={activePeriodProgress} 
          aria-valuemin={0} 
          aria-valuemax={100}
          aria-valuetext={`残り${remainingMinutes ?? 0}分（進捗${activePeriodProgress}%）`}
          aria-label="現在の授業進行状況"
          className="w-full h-1 bg-secondary/80 rounded-full mt-2.5 overflow-hidden"
        >
          <div 
            style={{ width: `${activePeriodProgress}%` }}
            className="h-full bg-blue-500 dark:bg-blue-400 rounded-full transition-all duration-500 ease-out"
          />
        </div>
      )}
    </div>
  )
}
