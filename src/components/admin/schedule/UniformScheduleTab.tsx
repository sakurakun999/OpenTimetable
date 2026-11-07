import { calculateUniformPeriods } from '../../../lib/scheduleEngine'

interface UniformScheduleTabProps {
  uniformDuration: number
  setUniformDuration: (val: number) => void
  uniformStartTime: string
  setUniformStartTime: (val: string) => void
  uniformBreak: number
  setUniformBreak: (val: number) => void
  uniformLunchBreak: number
  setUniformLunchBreak: (val: number) => void
}

export function UniformScheduleTab({
  uniformDuration,
  setUniformDuration,
  uniformStartTime,
  setUniformStartTime,
  uniformBreak,
  setUniformBreak,
  uniformLunchBreak,
  setUniformLunchBreak
}: UniformScheduleTabProps) {
  const previewPeriods = calculateUniformPeriods(
    uniformDuration,
    uniformBreak,
    uniformLunchBreak,
    uniformStartTime
  )

  return (
    <div className="space-y-4 py-1 animate-fade-in">
      <p className="text-xs sm:text-sm text-muted-foreground">
        指定した授業分数や休憩時間から、1〜7限の全時限を自動一括計算します。
      </p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <div>
          <label className="block text-sm font-bold text-foreground mb-1.5">
            1コマの授業時間 (分)
          </label>
          <input
            type="number"
            min="15"
            max="120"
            step="5"
            value={uniformDuration}
            onChange={(e) => setUniformDuration(parseInt(e.target.value, 10) || 45)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-secondary/50 border border-border text-foreground font-mono text-base font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
          />
        </div>
        <div>
          <label className="block text-sm font-bold text-foreground mb-1.5">
            1限開始時刻
          </label>
          <input
            type="time"
            value={uniformStartTime}
            onChange={(e) => setUniformStartTime(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-secondary/50 border border-border text-foreground font-mono text-base font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
          />
        </div>
        <div>
          <label className="block text-sm font-bold text-foreground mb-1.5">
            コマ間休憩 (分)
          </label>
          <input
            type="number"
            min="0"
            max="60"
            step="5"
            value={uniformBreak}
            onChange={(e) => setUniformBreak(parseInt(e.target.value, 10) || 10)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-secondary/50 border border-border text-foreground font-mono text-base font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
          />
        </div>
        <div>
          <label className="block text-sm font-bold text-foreground mb-1.5">
            昼休み時間 (分 / 4限後)
          </label>
          <input
            type="number"
            min="0"
            max="120"
            step="5"
            value={uniformLunchBreak}
            onChange={(e) => setUniformLunchBreak(parseInt(e.target.value, 10) || 45)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-secondary/50 border border-border text-foreground font-mono text-base font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
          />
        </div>
      </div>

      {/* 計算プレビュー (時間文字拡大・枠内完全収容) */}
      <div className="p-3 sm:p-4 rounded-xl bg-secondary/30 border border-border/60">
        <span className="font-bold text-foreground block mb-2 text-sm">計算プレビュー (1〜7限):</span>
        <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-2 font-mono text-center">
          {previewPeriods.map((p) => (
            <div key={p.num} className="p-2 rounded-xl bg-card/90 border border-border/70 flex flex-col items-center justify-center shadow-xs overflow-hidden min-w-0">
              <span className="font-black text-foreground text-xs sm:text-sm leading-tight">{p.num}限</span>
              <span className="text-xs sm:text-sm font-bold text-foreground whitespace-nowrap leading-tight mt-1">{p.start}</span>
              <span className="text-xs text-muted-foreground whitespace-nowrap leading-tight mt-0.5">〜 {p.end}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
