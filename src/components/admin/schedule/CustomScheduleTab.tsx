import { PeriodTimeInfo } from '../../../types/database'
import { timeToMinutes } from '../../../lib/dateUtils'

interface CustomScheduleTabProps {
  customPeriods: PeriodTimeInfo[]
  autoCascade: boolean
  setAutoCascade: (val: boolean) => void
  handleShiftAllCustomPeriods: (minutesDelta: number) => void
  handleCustomStartChange: (idx: number, newStart: string) => void
  handleCustomEndChange: (idx: number, newEnd: string) => void
  handleCustomDurationDelta: (idx: number, deltaMinutes: number) => void
}

export function CustomScheduleTab({
  customPeriods,
  autoCascade,
  setAutoCascade,
  handleShiftAllCustomPeriods,
  handleCustomStartChange,
  handleCustomEndChange,
  handleCustomDurationDelta
}: CustomScheduleTabProps) {
  return (
    <div className="space-y-4 py-1 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-border/50 pb-2">
        <p className="text-xs sm:text-sm text-muted-foreground">
          各時限の開始・終了時間や授業分数を個別に直接微調整できます。
        </p>
        <label className="flex items-center gap-2 cursor-pointer select-none shrink-0">
          <input
            type="checkbox"
            checked={autoCascade}
            onChange={(e) => setAutoCascade(e.target.checked)}
            className="w-4 h-4 rounded text-rose-600 focus:ring-rose-500 border-border"
          />
          <span className="text-sm font-semibold text-foreground">後続コマを自動連動</span>
        </label>
      </div>

      {/* 全体シフトボタン */}
      <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl bg-secondary/30 border border-border/60">
        <span className="text-sm font-bold text-muted-foreground">全時限一括シフト:</span>
        <div className="flex gap-1.5">
          <button
            type="button"
            onClick={() => handleShiftAllCustomPeriods(-10)}
            className="px-2.5 py-1.5 rounded-lg bg-secondary hover:bg-secondary/80 text-foreground text-sm font-mono font-bold transition-all border border-border cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            -10分
          </button>
          <button
            type="button"
            onClick={() => handleShiftAllCustomPeriods(-5)}
            className="px-2.5 py-1.5 rounded-lg bg-secondary hover:bg-secondary/80 text-foreground text-sm font-mono font-bold transition-all border border-border cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            -5分
          </button>
          <button
            type="button"
            onClick={() => handleShiftAllCustomPeriods(5)}
            className="px-2.5 py-1.5 rounded-lg bg-secondary hover:bg-secondary/80 text-foreground text-sm font-mono font-bold transition-all border border-border cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            +5分
          </button>
          <button
            type="button"
            onClick={() => handleShiftAllCustomPeriods(10)}
            className="px-2.5 py-1.5 rounded-lg bg-secondary hover:bg-secondary/80 text-foreground text-sm font-mono font-bold transition-all border border-border cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            +10分
          </button>
        </div>
      </div>

      {/* 時限別設定リスト（各要素の幅を確保し文字被りを完全防止） */}
      <div className="space-y-2.5">
        {customPeriods.map((p, idx) => {
          const minutes = timeToMinutes(p.end) - timeToMinutes(p.start)
          return (
            <div 
              key={p.num} 
              className="p-3 sm:p-3.5 rounded-xl border border-border bg-card/60 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-xs"
            >
              {/* 左: 時限番号 ＆ 中央: 開始・終了時間 */}
              <div className="flex items-center gap-2.5 sm:gap-3 w-full sm:w-auto justify-between sm:justify-start">
                <div className="flex items-center gap-1.5 font-bold font-mono shrink-0">
                  <span className="w-7 h-7 rounded-lg bg-secondary border border-border/80 flex items-center justify-center text-sm font-black text-foreground">
                    {p.num}
                  </span>
                  <span className="text-sm font-bold text-foreground">限</span>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <input
                    type="time"
                    value={p.start}
                    onChange={(e) => handleCustomStartChange(idx, e.target.value)}
                    className="w-28 sm:w-32 px-2.5 py-1.5 rounded-xl bg-secondary/60 border border-border font-mono text-sm sm:text-base font-bold text-foreground text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
                  />
                  <span className="text-sm font-bold text-muted-foreground px-0.5">〜</span>
                  <input
                    type="time"
                    value={p.end}
                    onChange={(e) => handleCustomEndChange(idx, e.target.value)}
                    className="w-28 sm:w-32 px-2.5 py-1.5 rounded-xl bg-secondary/60 border border-border font-mono text-sm sm:text-base font-bold text-foreground text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
                  />
                </div>
              </div>

              {/* 右: 分数バッジ ＆ 増減ボタン */}
              <div className="flex items-center gap-2 self-end sm:self-auto shrink-0">
                <div className="flex items-center gap-1 bg-secondary/80 border border-border/80 px-2.5 py-1.5 rounded-xl min-w-[58px] justify-center">
                  <span className="font-mono font-black text-sm sm:text-base text-foreground tabular-nums">{minutes}</span>
                  <span className="text-sm font-bold text-muted-foreground">分</span>
                </div>
                <div className="flex gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleCustomDurationDelta(idx, -5)}
                    className="w-8 h-8 rounded-lg bg-secondary hover:bg-secondary/80 flex items-center justify-center font-mono font-bold text-base text-foreground transition-all border border-border cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                    title="-5分"
                  >
                    -
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCustomDurationDelta(idx, 5)}
                    className="w-8 h-8 rounded-lg bg-secondary hover:bg-secondary/80 flex items-center justify-center font-mono font-bold text-base text-foreground transition-all border border-border cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                    title="+5分"
                  >
                    +
                  </button>
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
