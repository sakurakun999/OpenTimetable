import { PeriodTimeInfo } from '../../../types/database'
import {
  STANDARD_PERIODS_50,
  STANDARD_PERIODS_45,
  STANDARD_PERIODS_40
} from '../../../lib/scheduleEngine'

interface PresetScheduleTabProps {
  presetDuration: 40 | 45 | 50
  onSelectPreset: (duration: 40 | 45 | 50, periods: PeriodTimeInfo[]) => void
}

export function PresetScheduleTab({ presetDuration, onSelectPreset }: PresetScheduleTabProps) {
  return (
    <div className="space-y-3 py-1 animate-fade-in">
      <p className="text-xs text-muted-foreground">
        標準の時程パターンから選択します。全時限が一括で該当の分構造に切り替わります。
      </p>
      <div className="grid grid-cols-3 gap-2.5">
        <button
          type="button"
          onClick={() => onSelectPreset(50, STANDARD_PERIODS_50)}
          className={`p-3 rounded-xl border text-center transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer ${
            presetDuration === 50
              ? 'border-rose-500 bg-rose-500/15 text-rose-800 dark:text-rose-100 font-bold ring-2 ring-rose-500/30 shadow-xs'
              : 'border-border bg-secondary/30 text-muted-foreground hover:text-foreground hover:bg-secondary/50'
          }`}
        >
          <div className="text-base font-bold">50分</div>
          <div className="text-xs opacity-80 mt-0.5">通常時程</div>
        </button>
        <button
          type="button"
          onClick={() => onSelectPreset(45, STANDARD_PERIODS_45)}
          className={`p-3 rounded-xl border text-center transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer ${
            presetDuration === 45
              ? 'border-rose-500 bg-rose-500/15 text-rose-800 dark:text-rose-100 font-bold ring-2 ring-rose-500/30 shadow-xs'
              : 'border-border bg-secondary/30 text-muted-foreground hover:text-foreground hover:bg-secondary/50'
          }`}
        >
          <div className="text-base font-bold">45分</div>
          <div className="text-xs opacity-80 mt-0.5">短縮時程</div>
        </button>
        <button
          type="button"
          onClick={() => onSelectPreset(40, STANDARD_PERIODS_40)}
          className={`p-3 rounded-xl border text-center transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer ${
            presetDuration === 40
              ? 'border-rose-500 bg-rose-500/15 text-rose-800 dark:text-rose-100 font-bold ring-2 ring-rose-500/30 shadow-xs'
              : 'border-border bg-secondary/30 text-muted-foreground hover:text-foreground hover:bg-secondary/50'
          }`}
        >
          <div className="text-base font-bold">40分</div>
          <div className="text-xs opacity-80 mt-0.5">特別短縮</div>
        </button>
      </div>
    </div>
  )
}
