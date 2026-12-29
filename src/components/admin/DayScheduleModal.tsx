import { useState } from 'react';
import {
  DayOfWeek,
  Lesson,
  PeriodTimeInfo,
  getScheduleInfoForDay,
  DAYS_OF_WEEK_JP,
  STANDARD_PERIODS_50,
} from '../../types/database';
import { SITE_CONFIG } from '../../config/site';
import { Dialog } from '../ui/Dialog';
import { useToast } from '../../hooks/useToast';
import { timeToMinutes } from '../../lib/dateUtils';
import { Loader2, Save, Clock, Sliders, ListTree } from 'lucide-react';
import { PresetScheduleTab } from './schedule/PresetScheduleTab';
import { UniformScheduleTab } from './schedule/UniformScheduleTab';
import { CustomScheduleTab } from './schedule/CustomScheduleTab';

interface DayScheduleModalProps {
  selectedDay: DayOfWeek | null;
  onClose: () => void;
  lessons: Lesson[];
  saveLesson: (day: DayOfWeek, period: number, lessonName: string) => Promise<void>;
  deleteLesson: (day: DayOfWeek, period: number) => Promise<void>;
  onSuccess?: () => void;
}

const {
  defaultStartTime,
  defaultLessonMinutes,
  defaultBreakMinutes,
  defaultLunchBreakMinutes,
  maxPeriods,
} = SITE_CONFIG.schedule;

function computeInitialScheduleState(selectedDay: DayOfWeek, lessons: Lesson[]) {
  const scheduleInfo = getScheduleInfoForDay(selectedDay, lessons);
  const base = {
    scheduleMode: 'preset' as 'preset' | 'uniform' | 'custom',
    presetDuration: 50 as 40 | 45 | 50,
    uniformDuration: 45,
    uniformBreak: defaultBreakMinutes,
    uniformLunchBreak: defaultLunchBreakMinutes,
    uniformStartTime: defaultStartTime,
    customPeriods:
      scheduleInfo.periods.length > 0 ? scheduleInfo.periods : STANDARD_PERIODS_50,
  };

  if (scheduleInfo.type === 'shortened_45') {
    return { ...base, scheduleMode: 'preset' as const, presetDuration: 45 as const };
  }
  if (scheduleInfo.type === 'shortened_40') {
    return { ...base, scheduleMode: 'preset' as const, presetDuration: 40 as const };
  }
  if (scheduleInfo.type === 'standard') {
    return {
      ...base,
      scheduleMode: 'preset' as const,
      presetDuration: 50 as const,
      customPeriods: STANDARD_PERIODS_50,
    };
  }

  const durationRecord = lessons.find((l) => l.day_of_week === selectedDay && l.period === 0);
  const raw = durationRecord?.lesson_name?.trim() || '';
  if (raw.startsWith('{')) {
    try {
      const parsed = JSON.parse(raw);
      if (parsed.type === 'uniform') {
        return {
          ...base,
          scheduleMode: 'uniform' as const,
          uniformDuration: parsed.duration || 45,
          uniformBreak: parsed.breakMinutes ?? defaultBreakMinutes,
          uniformLunchBreak: parsed.lunchBreakMinutes ?? defaultLunchBreakMinutes,
          uniformStartTime: parsed.startTime || defaultStartTime,
        };
      }
    } catch {
      // fallback to custom
    }
  }

  return { ...base, scheduleMode: 'custom' as const };
}

function DayScheduleModalInner({
  selectedDay,
  onClose,
  lessons,
  saveLesson,
  deleteLesson,
  onSuccess,
}: Omit<DayScheduleModalProps, 'selectedDay'> & { selectedDay: DayOfWeek }) {
  const { toast } = useToast();
  const initial = computeInitialScheduleState(selectedDay, lessons);

  const [scheduleMode, setScheduleMode] = useState<'preset' | 'uniform' | 'custom'>(
    initial.scheduleMode,
  );
  const [presetDuration, setPresetDuration] = useState<40 | 45 | 50>(initial.presetDuration);
  const [uniformDuration, setUniformDuration] = useState<number>(initial.uniformDuration);
  const [uniformBreak, setUniformBreak] = useState<number>(initial.uniformBreak);
  const [uniformLunchBreak, setUniformLunchBreak] = useState<number>(initial.uniformLunchBreak);
  const [uniformStartTime, setUniformStartTime] = useState<string>(initial.uniformStartTime);
  const [customPeriods, setCustomPeriods] = useState<PeriodTimeInfo[]>(initial.customPeriods);
  const [autoCascade, setAutoCascade] = useState<boolean>(true);
  const [saveSubmitting, setSaveSubmitting] = useState(false);

  const minutesToTime = (totalMinutes: number): string => {
    const normalized = ((totalMinutes % 1440) + 1440) % 1440;
    const h = Math.floor(normalized / 60);
    const m = normalized % 60;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  };

  const handleCustomDurationChange = (idx: number, newMinutes: number) => {
    if (isNaN(newMinutes) || newMinutes <= 0) return;
    const next = [...customPeriods];
    const curStartM = timeToMinutes(next[idx].start);
    const oldEndM = timeToMinutes(next[idx].end);
    const newEndM = curStartM + newMinutes;
    const deltaM = newEndM - oldEndM;

    next[idx] = { ...next[idx], end: minutesToTime(newEndM) };

    if (autoCascade && deltaM !== 0) {
      for (let i = idx + 1; i < next.length; i++) {
        const sM = timeToMinutes(next[i].start) + deltaM;
        const eM = timeToMinutes(next[i].end) + deltaM;
        next[i] = { ...next[i], start: minutesToTime(sM), end: minutesToTime(eM) };
      }
    }

    setCustomPeriods(next);
  };

  const handleCustomDurationDelta = (idx: number, deltaMinutes: number) => {
    const curMinutes =
      timeToMinutes(customPeriods[idx].end) - timeToMinutes(customPeriods[idx].start);
    handleCustomDurationChange(idx, curMinutes + deltaMinutes);
  };

  const handleCustomStartChange = (idx: number, newStart: string) => {
    if (!newStart) return;
    const next = [...customPeriods];
    const oldStartM = timeToMinutes(next[idx].start);
    const newStartM = timeToMinutes(newStart);
    const deltaM = newStartM - oldStartM;
    const curDuration = timeToMinutes(next[idx].end) - oldStartM;

    next[idx] = { ...next[idx], start: newStart, end: minutesToTime(newStartM + curDuration) };

    if (autoCascade && deltaM !== 0) {
      for (let i = idx + 1; i < next.length; i++) {
        const sM = timeToMinutes(next[i].start) + deltaM;
        const eM = timeToMinutes(next[i].end) + deltaM;
        next[i] = { ...next[i], start: minutesToTime(sM), end: minutesToTime(eM) };
      }
    }

    setCustomPeriods(next);
  };

  const handleCustomEndChange = (idx: number, newEnd: string) => {
    if (!newEnd) return;
    const next = [...customPeriods];
    const startM = timeToMinutes(next[idx].start);
    const newEndM = timeToMinutes(newEnd);
    const deltaM = newEndM - timeToMinutes(next[idx].end);

    if (newEndM <= startM) return;

    next[idx] = { ...next[idx], end: newEnd };

    if (autoCascade && deltaM !== 0) {
      for (let i = idx + 1; i < next.length; i++) {
        const sM = timeToMinutes(next[i].start) + deltaM;
        const eM = timeToMinutes(next[i].end) + deltaM;
        next[i] = { ...next[i], start: minutesToTime(sM), end: minutesToTime(eM) };
      }
    }

    setCustomPeriods(next);
  };

  const handleShiftAllCustomPeriods = (minutesDelta: number) => {
    const next = customPeriods.map((p) => ({
      ...p,
      start: minutesToTime(timeToMinutes(p.start) + minutesDelta),
      end: minutesToTime(timeToMinutes(p.end) + minutesDelta),
    }));
    setCustomPeriods(next);
  };

  const handleSaveDayDuration = async () => {
    if (scheduleMode === 'uniform') {
      if (isNaN(uniformDuration) || uniformDuration < 10 || uniformDuration > 180) {
        toast('授業時間は10分〜180分の間で設定してください', 'error');
        return;
      }
      if (isNaN(uniformBreak) || uniformBreak < 0 || uniformBreak > 120) {
        toast('コマ間休憩は0分〜120分の間で設定してください', 'error');
        return;
      }
      if (isNaN(uniformLunchBreak) || uniformLunchBreak < 0 || uniformLunchBreak > 180) {
        toast('昼休み時間は0分〜180分の間で設定してください', 'error');
        return;
      }
      if (!uniformStartTime || !/^([01]\d|2[0-3]):[0-5]\d$/.test(uniformStartTime)) {
        toast('開始時刻の形式（00:00〜23:59）が正しくありません', 'error');
        return;
      }
      const startM = timeToMinutes(uniformStartTime);
      const totalDayEndM =
        startM + uniformDuration * maxPeriods + uniformBreak * Math.max(0, maxPeriods - 2) + uniformLunchBreak;
      if (totalDayEndM >= 1440) {
        toast('最終時限の終了時刻が24:00を超えています。開始時刻または分数を調整してください', 'error');
        return;
      }
    }

    if (scheduleMode === 'custom') {
      for (let i = 0; i < customPeriods.length; i++) {
        const p = customPeriods[i];
        if (
          !/^([01]\d|2[0-3]):[0-5]\d$/.test(p.start) ||
          !/^([01]\d|2[0-3]):[0-5]\d$/.test(p.end)
        ) {
          toast(`${p.num}限の時刻形式（00:00〜23:59）が正しくありません`, 'error');
          return;
        }
        const sM = timeToMinutes(p.start);
        const eM = timeToMinutes(p.end);
        if (eM <= sM) {
          toast(`${p.num}限の終了時刻（${p.end}）は開始時刻（${p.start}）より後である必要があります`, 'error');
          return;
        }
        if (eM - sM < 10 || eM - sM > 180) {
          toast(`${p.num}限の授業時間は10分〜180分の間で設定してください`, 'error');
          return;
        }
        if (i > 0) {
          const prev = customPeriods[i - 1];
          const prevEndM = timeToMinutes(prev.end);
          if (sM < prevEndM) {
            toast(`${prev.num}限の終了（${prev.end}）と${p.num}限の開始（${p.start}）が重複しています`, 'error');
            return;
          }
        }
      }
    }

    try {
      setSaveSubmitting(true);
      if (scheduleMode === 'preset') {
        if (presetDuration === defaultLessonMinutes) {
          await deleteLesson(selectedDay, 0);
          toast(`${DAYS_OF_WEEK_JP[selectedDay]}を通常時程（${defaultLessonMinutes}分）に設定しました`, 'success');
        } else {
          await saveLesson(selectedDay, 0, String(presetDuration));
          toast(`${DAYS_OF_WEEK_JP[selectedDay]}を${presetDuration}分時程に設定しました`, 'success');
        }
      } else if (scheduleMode === 'uniform') {
        const config = {
          type: 'uniform',
          duration: uniformDuration,
          breakMinutes: uniformBreak,
          lunchBreakMinutes: uniformLunchBreak,
          startTime: uniformStartTime,
        };
        await saveLesson(selectedDay, 0, JSON.stringify(config));
        toast(`${DAYS_OF_WEEK_JP[selectedDay]}を特別時程（${uniformDuration}分）に設定しました`, 'success');
      } else if (scheduleMode === 'custom') {
        const config = {
          type: 'custom',
          periods: customPeriods,
        };
        await saveLesson(selectedDay, 0, JSON.stringify(config));
        toast(`${DAYS_OF_WEEK_JP[selectedDay]}を特別時程（時限別カスタム）に設定しました`, 'success');
      }

      onClose();
      onSuccess?.();
    } catch (err: unknown) {
      console.error('Error saving schedule duration:', err);
      const msg = err instanceof Error ? err.message : '時程の保存に失敗しました';
      toast(msg, 'error');
    } finally {
      setSaveSubmitting(false);
    }
  };

  return (
    <Dialog
      isOpen={true}
      onClose={onClose}
      title={`${DAYS_OF_WEEK_JP[selectedDay]} の授業時間設定`}
      maxWidth="2xl"
      closable={!saveSubmitting}
    >
      <div className="space-y-4 pt-1">
        <div className="flex p-1 rounded-xl bg-secondary/50 border border-border gap-1">
          <button
            type="button"
            onClick={() => setScheduleMode('preset')}
            className={`flex-1 py-2 px-2.5 rounded-lg text-xs sm:text-sm font-bold transition-all flex items-center justify-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer ${
              scheduleMode === 'preset'
                ? 'bg-card text-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <Clock className="size-4" />
            <span>規定時程</span>
          </button>
          <button
            type="button"
            onClick={() => setScheduleMode('uniform')}
            className={`flex-1 py-2 px-2.5 rounded-lg text-xs sm:text-sm font-bold transition-all flex items-center justify-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer ${
              scheduleMode === 'uniform'
                ? 'bg-card text-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <Sliders className="size-4" />
            <span>一括</span>
          </button>
          <button
            type="button"
            onClick={() => setScheduleMode('custom')}
            className={`flex-1 py-2 px-2.5 rounded-lg text-xs sm:text-sm font-bold transition-all flex items-center justify-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer ${
              scheduleMode === 'custom'
                ? 'bg-card text-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <ListTree className="size-4" />
            <span>手動</span>
          </button>
        </div>

        {scheduleMode === 'preset' && (
          <PresetScheduleTab
            presetDuration={presetDuration}
            onSelectPreset={(dur, periods) => {
              setPresetDuration(dur);
              setCustomPeriods(periods);
            }}
          />
        )}

        {scheduleMode === 'uniform' && (
          <UniformScheduleTab
            uniformDuration={uniformDuration}
            setUniformDuration={setUniformDuration}
            uniformStartTime={uniformStartTime}
            setUniformStartTime={setUniformStartTime}
            uniformBreak={uniformBreak}
            setUniformBreak={setUniformBreak}
            uniformLunchBreak={uniformLunchBreak}
            setUniformLunchBreak={setUniformLunchBreak}
          />
        )}

        {scheduleMode === 'custom' && (
          <CustomScheduleTab
            customPeriods={customPeriods}
            autoCascade={autoCascade}
            setAutoCascade={setAutoCascade}
            handleShiftAllCustomPeriods={handleShiftAllCustomPeriods}
            handleCustomStartChange={handleCustomStartChange}
            handleCustomEndChange={handleCustomEndChange}
            handleCustomDurationDelta={handleCustomDurationDelta}
          />
        )}

        <div className="flex gap-2.5 pt-2 border-t border-border/60">
          <button
            type="button"
            onClick={onClose}
            disabled={saveSubmitting}
            className="flex-1 py-2.5 rounded-xl bg-secondary hover:bg-secondary/80 text-muted-foreground text-sm font-bold transition-colors border border-border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer"
          >
            キャンセル
          </button>
          <button
            type="button"
            onClick={handleSaveDayDuration}
            disabled={saveSubmitting}
            className="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-sm font-bold transition-colors flex items-center justify-center gap-1.5 shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 cursor-pointer"
          >
            {saveSubmitting ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Save className="size-4" />
            )}
            <span>時程を保存</span>
          </button>
        </div>
      </div>
    </Dialog>
  );
}

export function DayScheduleModal(props: DayScheduleModalProps) {
  if (!props.selectedDay) return null;
  return <DayScheduleModalInner key={props.selectedDay} {...props} selectedDay={props.selectedDay} />;
}
