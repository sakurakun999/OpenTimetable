import { useMemo } from 'react'
import { DayOfWeek, Lesson, DAYS_LIST, DAYS_OF_WEEK_JP, DAYS_SHORT_JP, getScheduleInfoForDay, getPeriodsForDay } from '../../types/database'
import { getLessonColorClass, findLesson, getDailyUnifiedFontSizeClass } from '../../lib/utils'
import { SmartLessonName } from '../ui/SmartLessonName'

interface DailyTimetableProps {
  lessons: Lesson[]
  todayKey: DayOfWeek | null
  selectedDay: DayOfWeek
  setSelectedDay: (day: DayOfWeek) => void
  currentPeriodNum: number
  effectiveCurrentPeriodNum: number
  isAllLessonsFinishedOfToday: boolean
  getPersonalizedLessonName: (name: string) => string
}

export function DailyTimetable({
  lessons,
  todayKey,
  selectedDay,
  setSelectedDay,
  currentPeriodNum,
  effectiveCurrentPeriodNum,
  isAllLessonsFinishedOfToday,
  getPersonalizedLessonName
}: DailyTimetableProps) {
  const selectedPeriods = useMemo(
    () => getPeriodsForDay(selectedDay, lessons),
    [selectedDay, lessons]
  )

  // 連続コマを結合したカードのリストを作成
  const mergedCards = useMemo(() => {
    const cards: Array<{
      startPeriod: number
      spanCount: number
      periodNums: number[]
      lesson: Lesson | undefined
    }> = []

    let i = 0
    while (i < selectedPeriods.length) {
      const currentP = selectedPeriods[i]
      const currentLesson = findLesson(lessons, selectedDay, currentP.num)
      const currentLessonName = currentLesson ? getPersonalizedLessonName(currentLesson.lesson_name) : ''

      if (!currentLessonName) {
        cards.push({
          startPeriod: currentP.num,
          spanCount: 1,
          periodNums: [currentP.num],
          lesson: undefined
        })
        i++
        continue
      }

      let span = 1
      const periodNums = [currentP.num]
      while (i + span < selectedPeriods.length) {
        const nextP = selectedPeriods[i + span]
        const nextLesson = findLesson(lessons, selectedDay, nextP.num)
        const nextLessonName = nextLesson ? getPersonalizedLessonName(nextLesson.lesson_name) : ''
        if (nextLessonName === currentLessonName) {
          periodNums.push(nextP.num)
          span++
        } else {
          break
        }
      }

      cards.push({
        startPeriod: currentP.num,
        spanCount: span,
        periodNums,
        lesson: currentLesson
      })
      i += span
    }
    return cards
  }, [selectedDay, selectedPeriods, lessons, getPersonalizedLessonName])

  // 選択曜日の全授業名（パーソナライズ反映後）から、最も小さいサイズに合わせた統一フォントサイズクラスを算出
  const unifiedFontSizeClass = useMemo(() => {
    const lessonNames = mergedCards
      .filter((card): card is typeof card & { lesson: Lesson } => Boolean(card.lesson))
      .map(card => getPersonalizedLessonName(card.lesson.lesson_name))
    return getDailyUnifiedFontSizeClass(lessonNames)
  }, [mergedCards, getPersonalizedLessonName])

  return (
    <div className="rounded-2xl border border-border bg-card/45 glass p-3 sm:p-3.5 md:p-4 pb-3 sm:pb-4 flex-1 min-h-0 flex flex-col gap-2.5 sm:gap-3 shadow-sm animate-fade-in daily-card-container">
      {/* 曜日セレクター (ARIA Tablist) - 5列均等グリッドでスクロール不要化 */}
      <div role="tablist" aria-label="表示曜日" className="grid grid-cols-5 gap-1.5 sm:gap-2.5 w-full pb-2 sm:pb-3 border-b border-border/50 shrink-0">
        {DAYS_LIST.map((day) => {
          const isSelected = selectedDay === day
          const isRealToday = todayKey !== null && day === todayKey
          const scheduleInfo = getScheduleInfoForDay(day, lessons)
          const badgeLabel = scheduleInfo.badgeLabel // '45分' | '40分' | '特別' | null

          return (
            <button
              key={day}
              id={`daily-tab-${day}`}
              type="button"
              role="tab"
              aria-selected={isSelected}
              aria-controls={`daily-panel-${day}`}
              tabIndex={isSelected ? 0 : -1}
              onClick={() => setSelectedDay(day)}
              onKeyDown={(e) => {
                const currentIndex = DAYS_LIST.indexOf(day)
                if (e.key === 'ArrowRight') {
                  e.preventDefault()
                  const nextIndex = (currentIndex + 1) % DAYS_LIST.length
                  setSelectedDay(DAYS_LIST[nextIndex])
                } else if (e.key === 'ArrowLeft') {
                  e.preventDefault()
                  const prevIndex = (currentIndex - 1 + DAYS_LIST.length) % DAYS_LIST.length
                  setSelectedDay(DAYS_LIST[prevIndex])
                } else if (e.key === 'Home') {
                  e.preventDefault()
                  setSelectedDay(DAYS_LIST[0])
                } else if (e.key === 'End') {
                  e.preventDefault()
                  setSelectedDay(DAYS_LIST[DAYS_LIST.length - 1])
                }
              }}
              aria-label={`${DAYS_OF_WEEK_JP[day]}曜日を選択`}
              className={`w-full h-14 sm:h-14 md:h-15 rounded-xl border transition-all duration-200 px-1 py-1 text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary flex items-center justify-center daily-tab-button ${
                isSelected
                  ? 'bg-foreground border-foreground text-background font-bold shadow-sm'
                  : 'bg-secondary/40 border-border text-muted-foreground hover:text-foreground hover:bg-secondary/60'
              }`}
            >
              {isRealToday ? (
                /* 今日: スマホでは縦配置、PCでは横配置 */
                <div className="flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-1.5">
                  <span className="text-xl sm:text-2xl font-black leading-none select-none tracking-tight order-2 sm:order-1">
                    {DAYS_SHORT_JP[day]}
                  </span>
                  <span className={`text-xs font-bold tracking-tight leading-none px-1.5 py-0.5 rounded-full order-1 sm:order-2 transition-colors ${
                    isSelected
                      ? 'bg-blue-500/25 text-blue-200 ring-1 ring-blue-400/40 dark:bg-blue-600/20 dark:text-blue-700 dark:ring-blue-600/30'
                      : 'bg-blue-500/10 text-blue-600 ring-1 ring-blue-500/20 dark:bg-blue-500/20 dark:text-blue-300 dark:ring-blue-400/30'
                  }`}>
                    今日
                  </span>
                  {badgeLabel && (
                    <span className={`text-xs sm:text-sm font-bold tabular-nums leading-none order-3 ${
                      isSelected ? 'text-amber-200 dark:text-amber-300' : 'text-amber-800 dark:text-amber-300'
                    }`}>
                      {badgeLabel}
                    </span>
                  )}
                </div>
              ) : (
                /* 今日以外: 曜日ラベルが上下中央・左右中央に配置 */
                <div className="flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-1.5">
                  <span className="text-xl sm:text-2xl font-black leading-none select-none tracking-tight">
                    {DAYS_SHORT_JP[day]}
                  </span>
                  {badgeLabel && (
                    <span className={`text-xs sm:text-sm font-bold tabular-nums leading-none ${
                      isSelected ? 'text-amber-200 dark:text-amber-300' : 'text-amber-800 dark:text-amber-300'
                    }`}>
                      {badgeLabel}
                    </span>
                  )}
                </div>
              )}
            </button>
          )
        })}
      </div>

      {/* 接続型タイムラインリスト (CSS Grid) - 1限の枠線やアクティブリングがクリップされないよう安全なパディングを確保 */}
      <div 
        id={`daily-panel-${selectedDay}`}
        role="tabpanel"
        aria-labelledby={`daily-tab-${selectedDay}`}
        tabIndex={0}
        className="relative mt-1 sm:mt-1.5 flex-1 min-h-0 overflow-hidden transition-all duration-300 ease-in-out p-1.5 sm:p-2 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary rounded-xl"
      >
        <div 
          style={{
            gridTemplateRows: `repeat(${selectedPeriods.length}, minmax(0, 1fr))`
          }}
          className="grid grid-cols-[58px_16px_1fr] sm:grid-cols-[68px_20px_1fr] gap-x-2.5 sm:gap-x-3.5 gap-y-1.5 sm:gap-y-2 h-full items-stretch transition-all duration-300 ease-in-out"
        >
          {/* 0. タイムラインの縦線 */}
          <div 
            style={{
              gridColumn: 2,
              gridRow: `1 / span ${selectedPeriods.length}`,
              pointerEvents: 'none'
            }}
            className="relative w-full h-full flex justify-center"
          >
            <div className="w-0.5 bg-border/60 dark:bg-zinc-800/80 my-2 h-[calc(100%-16px)]" />
          </div>

          {/* 1. 左側: 時限と開始時刻 & 中列: タイムラインドット (全時限) */}
          {selectedPeriods.map((period, idx) => {
            const isCurrentTime = selectedDay === todayKey && period.num === currentPeriodNum
            const isPast = currentPeriodNum !== -1 && period.num < currentPeriodNum && selectedDay === todayKey
            const lesson = findLesson(lessons, selectedDay, period.num)
            const gridRowIndex = idx + 1

            return (
              <div key={period.num} style={{ gridRow: gridRowIndex, display: 'contents' }}>
                {/* 時限と時間 */}
                <div 
                  style={{ gridRow: gridRowIndex, gridColumn: 1 }}
                  className={`text-right select-none flex flex-col justify-center min-h-0 transition-all duration-300 py-0.5 ${
                    isPast ? 'opacity-80 saturate-[0.7]' : ''
                  }`}
                >
                  <div className={`font-mono tabular-nums leading-none flex items-baseline justify-end ${
                    isCurrentTime ? 'text-blue-600 dark:text-blue-200' : 'text-foreground/85'
                  }`}>
                    <span className="text-lg sm:text-xl md:text-2xl font-black">
                      {period.num}
                    </span>
                    <span className="text-xs sm:text-sm md:text-base font-bold ml-0.5 opacity-80">
                      限
                    </span>
                  </div>
                  <div className="text-xs sm:text-sm md:text-sm text-muted-foreground font-mono tabular-nums font-semibold mt-1 leading-none">
                    {period.start}
                  </div>
                </div>

                {/* タイムライン接続ドット */}
                <div 
                  style={{ gridRow: gridRowIndex, gridColumn: 2 }}
                  className={`relative z-10 flex items-center justify-center shrink-0 min-h-0 transition-all duration-300 ${
                    isPast ? 'opacity-70 saturate-[0.7]' : ''
                  }`}
                >
                  {isCurrentTime ? (
                     <div className="size-2.5 sm:size-3 rounded-full bg-blue-500 ring-4 ring-blue-500/30 shadow-[0_0_8px_rgba(59,130,246,0.4)]" />
                  ) : (
                    <div className={`size-2 sm:size-2.5 rounded-full border-2 ${
                      lesson 
                        ? 'bg-foreground border-foreground' 
                        : 'bg-background border-border'
                    }`} />
                  )}
                </div>
              </div>
            )
          })}

          {/* 2. 右側: 授業カード (連続コマは span で縦結合) */}
          {mergedCards.map((card) => {
            const isCurrentActive = selectedDay === todayKey && card.periodNums.includes(effectiveCurrentPeriodNum)
            const isPast = currentPeriodNum !== -1 && card.periodNums.every(num => num < currentPeriodNum) && selectedDay === todayKey
            
            const isNext = selectedDay === todayKey && 
              !isAllLessonsFinishedOfToday &&
              effectiveCurrentPeriodNum !== -1 && 
              card.startPeriod > effectiveCurrentPeriodNum &&
              !selectedPeriods.slice(effectiveCurrentPeriodNum, card.startPeriod - 1).some(prevP => findLesson(lessons, selectedDay, prevP.num))

            const displayLessonName = card.lesson ? getPersonalizedLessonName(card.lesson.lesson_name) : ''
            const colorClass = card.lesson ? getLessonColorClass(displayLessonName) : ''

            const startIdx = selectedPeriods.findIndex(p => p.num === card.startPeriod) + 1

            return (
              <div
                key={card.startPeriod}
                style={{
                  gridRow: `${startIdx} / span ${card.spanCount}`,
                  gridColumn: 3
                }}
                className={`transition-all duration-300 ease-in-out h-full ${
                  isPast ? 'opacity-80 saturate-[0.7]' : ''
                }`}
              >
                <div className={`p-2 px-3 sm:p-2.5 sm:px-4 rounded-xl border transition-all duration-300 ease-in-out flex items-center justify-between gap-2.5 w-full h-full ${
                  card.lesson ? colorClass : 'bg-secondary/15 border-border/40'
                } ${
                  isCurrentActive
                    ? 'ring-2 ring-blue-500 dark:ring-blue-400 ring-offset-2 ring-offset-background border-blue-500/80 shadow-[0_0_12px_rgba(59,130,246,0.25)] z-10'
                    : ''
                }`}>
                  {card.lesson ? (
                    <>
                      <SmartLessonName
                        name={displayLessonName}
                        spanCount={card.spanCount}
                        context="daily"
                        fontSizeClass={unifiedFontSizeClass}
                        className="text-left"
                        containerClassName="items-start w-auto flex-1 my-0"
                      />
                      
                      {isNext && !isCurrentActive && (
                        <div className="flex items-center gap-1.5 shrink-0">
                          <span className="text-xs sm:text-sm font-bold tracking-wider text-blue-700 dark:text-blue-300 bg-blue-500/15 border border-blue-500/25 px-2 py-0.5 rounded shadow-xs">
                            次
                          </span>
                        </div>
                      )}
                    </>
                  ) : (
                    <span className="text-muted-foreground/40 text-base sm:text-lg md:text-xl font-mono font-bold select-none w-full text-center">
                      -
                    </span>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
