import { SITE_CONFIG } from '../../../config/site';
import { calculateUniformPeriods } from '../../../lib/scheduleEngine';

interface UniformScheduleTabProps {
  uniformDuration: number;
  setUniformDuration: (val: number) => void;
  uniformStartTime: string;
  setUniformStartTime: (val: string) => void;
  uniformBreak: number;
  setUniformBreak: (val: number) => void;
  uniformLunchBreak: number;
  setUniformLunchBreak: (val: number) => void;
}

export function UniformScheduleTab({
  uniformDuration,
  setUniformDuration,
  uniformStartTime,
  setUniformStartTime,
  uniformBreak,
  setUniformBreak,
  uniformLunchBreak,
  setUniformLunchBreak,
}: UniformScheduleTabProps) {
  const { maxPeriods, lunchAfterPeriod } = SITE_CONFIG.schedule;
  const previewPeriods = calculateUniformPeriods(
    uniformDuration,
    uniformBreak,
    uniformLunchBreak,
    uniformStartTime,
  );

  return (
    <div className="space-y-4 py-1 animate-fade-in">
      <p className="text-xs sm:text-sm text-muted-foreground">
        指定した授業分数や休憩時間から、1〜{maxPeriods}限の全時限を自動計算します。
      </p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <div>
          <label className="block text-sm font-bold text-foreground mb-1.5">
            1コマの授業時間 (分)
          </label>
          <input
            type="number"
            min="10"
            max="180"
            step="5"
            value={uniformDuration}
            onChange={(e) => {
              const v = parseInt(e.target.value, 10);
              setUniformDuration(Number.isNaN(v) ? 10 : v);
            }}
            className="w-full px-3.5 py-2.5 rounded-xl bg-secondary/50 border border-border text-foreground font-mono text-base font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
          />
        </div>
        <div>
          <label className="block text-sm font-bold text-foreground mb-1.5">1限開始時刻</label>
          <input
            type="time"
            value={uniformStartTime}
            onChange={(e) => setUniformStartTime(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-secondary/50 border border-border text-foreground font-mono text-base font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
          />
        </div>
        <div>
          <label className="block text-sm font-bold text-foreground mb-1.5">
            コマ間休憩 (分・0分可)
          </label>
          <input
            type="number"
            min="0"
            max="120"
            step="5"
            value={uniformBreak}
            onChange={(e) => {
              const v = parseInt(e.target.value, 10);
              setUniformBreak(Number.isNaN(v) ? 0 : Math.max(0, v));
            }}
            className="w-full px-3.5 py-2.5 rounded-xl bg-secondary/50 border border-border text-foreground font-mono text-base font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
          />
        </div>
        <div>
          <label className="block text-sm font-bold text-foreground mb-1.5">
            昼休み時間 (分 / {lunchAfterPeriod}限後)
          </label>
          <input
            type="number"
            min="0"
            max="180"
            step="5"
            value={uniformLunchBreak}
            onChange={(e) => {
              const v = parseInt(e.target.value, 10);
              setUniformLunchBreak(Number.isNaN(v) ? 0 : Math.max(0, v));
            }}
            className="w-full px-3.5 py-2.5 rounded-xl bg-secondary/50 border border-border text-foreground font-mono text-base font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
          />
        </div>
      </div>

      <div className="p-3 sm:p-4 rounded-xl bg-secondary/30 border border-border/60">
        <span className="font-bold text-foreground block mb-2 text-sm">
          計算プレビュー (1〜{maxPeriods}限):
        </span>
        <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-2 font-mono text-center">
          {previewPeriods.map((p) => (
            <div
              key={p.num}
              className="p-2 rounded-xl bg-card/90 border border-border/70 flex flex-col items-center justify-center shadow-xs overflow-hidden min-w-0"
            >
              <span className="font-black text-foreground text-xs sm:text-sm leading-tight">
                {p.num}限
              </span>
              <span className="text-xs sm:text-sm font-bold text-foreground whitespace-nowrap leading-tight mt-1">
                {p.start}
              </span>
              <span className="text-xs text-muted-foreground whitespace-nowrap leading-tight mt-0.5">
                〜 {p.end}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
