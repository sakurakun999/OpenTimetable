import { useState, useEffect } from 'react'
import { 
  DayOfWeek, 
  Lesson, 
  PeriodTimeInfo, 
  getScheduleInfoForDay, 
  DAYS_OF_WEEK_JP,
  STANDARD_PERIODS_50
} from '../../types/database'
import { Dialog } from '../ui/Dialog'
import { useToast } from '../../hooks/useToast'
import { timeToMinutes } from '../../lib/dateUtils'
import { Loader2, Save, Clock, Sliders, ListTree } from 'lucide-react'
import { PresetScheduleTab } from './schedule/PresetScheduleTab'
import { UniformScheduleTab } from './schedule/UniformScheduleTab'
import { CustomScheduleTab } from './schedule/CustomScheduleTab'

interface DayScheduleModalProps {
  selectedDay: DayOfWeek | null
  onClose: () => void
  lessons: Lesson[]
  saveLesson: (day: DayOfWeek, period: number, lessonName: string) => Promise<void>
  deleteLesson: (day: DayOfWeek, period: number) => Promise<void>
  onSuccess?: () => void
}

export function DayScheduleModal({
  selectedDay,
  onClose,
  lessons,
  saveLesson,
  deleteLesson,
  onSuccess
}: DayScheduleModalProps) {
  const { toast } = useToast()

  const [scheduleMode, setScheduleMode] = useState<'preset' | 'uniform' | 'custom'>('preset')
  const [presetDuration, setPresetDuration] = useState<40 | 45 | 50>(50)
  const [uniformDuration, setUniformDuration] = useState<number>(45)
  const [uniformBreak, setUniformBreak] = useState<number>(10)
  const [uniformLunchBreak, setUniformLunchBreak] = useState<number>(45)
  const [uniformStartTime, setUniformStartTime] = useState<string>('08:40')
  const [customPeriods, setCustomPeriods] = useState<PeriodTimeInfo[]>(STANDARD_PERIODS_50)
  const [autoCascade, setAutoCascade] = useState<boolean>(true)
  const [saveSubmitting, setSaveSubmitting] = useState(false)

  const minutesToTime = (totalMinutes: number): string => {
    const normalized = ((totalMinutes % 1440) + 1440) % 1440
    const h = Math.floor(normalized / 60)
    const m = normalized % 60
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
  }

  // ダイアログが開かれたときに現在の時程設定を反映
  useEffect(() => {
    if (!selectedDay) return

    const scheduleInfo = getScheduleInfoForDay(selectedDay, lessons)
    
    if (scheduleInfo.type === 'shortened_45') {
      setScheduleMode('preset')
      setPresetDuration(45)
    } else if (scheduleInfo.type === 'shortened_40') {
      setScheduleMode('preset')
      setPresetDuration(40)
    } else if (scheduleInfo.type === 'standard') {
      setScheduleMode('preset')
      setPresetDuration(50)
      setCustomPeriods(STANDARD_PERIODS_50)
    } else {
      const durationRecord = lessons.find(l => l.day_of_week === selectedDay && l.period === 0)
      const raw = durationRecord?.lesson_name?.trim() || ''
      if (raw.startsWith('{')) {
        try {
          const parsed = JSON.parse(raw)
          if (parsed.type === 'uniform') {
            setScheduleMode('uniform')
            setUniformDuration(parsed.duration || 45)
            setUniformBreak(parsed.breakMinutes ?? 10)
            setUniformLunchBreak(parsed.lunchBreakMinutes ?? 45)
            setUniformStartTime(parsed.startTime || '08:40')
            setCustomPeriods(scheduleInfo.periods)
            return
          }
        } catch {
          void 0
        }
      }
      setScheduleMode('custom')
      setCustomPeriods(scheduleInfo.periods.length > 0 ? scheduleInfo.periods : STANDARD_PERIODS_50)
    }
  }, [selectedDay, lessons])

  const handleCustomDurationChange = (idx: number, newMinutes: number) => {
    if (isNaN(newMinutes) || newMinutes <= 0) return
    const next = [...customPeriods]
    const curStartM = timeToMinutes(next[idx].start)
    const oldEndM = timeToMinutes(next[idx].end)
    const newEndM = curStartM + newMinutes
    const deltaM = newEndM - oldEndM

    next[idx] = {
      ...next[idx],
      end: minutesToTime(newEndM)
    }

    if (autoCascade && deltaM !== 0) {
      for (let i = idx + 1; i < next.length; i++) {
        const sM = timeToMinutes(next[i].start) + deltaM
        const eM = timeToMinutes(next[i].end) + deltaM
        next[i] = {
          ...next[i],
          start: minutesToTime(sM),
          end: minutesToTime(eM)
        }
      }
    }

    setCustomPeriods(next)
  }

  const handleCustomDurationDelta = (idx: number, deltaMinutes: number) => {
    const curMinutes = timeToMinutes(customPeriods[idx].end) - timeToMinutes(customPeriods[idx].start)
    handleCustomDurationChange(idx, curMinutes + deltaMinutes)
  }

  const handleCustomStartChange = (idx: number, newStart: string) => {
    if (!newStart) return
    const next = [...customPeriods]
    const oldStartM = timeToMinutes(next[idx].start)
    const newStartM = timeToMinutes(newStart)
    const deltaM = newStartM - oldStartM

    const curDuration = timeToMinutes(next[idx].end) - oldStartM
    next[idx] = {
      ...next[idx],
      start: newStart,
      end: minutesToTime(newStartM + curDuration)
    }

    if (autoCascade && deltaM !== 0) {
      for (let i = idx + 1; i < next.length; i++) {
        const sM = timeToMinutes(next[i].start) + deltaM
        const eM = timeToMinutes(next[i].end) + deltaM
        next[i] = {
          ...next[i],
          start: minutesToTime(sM),
          end: minutesToTime(eM)
        }
      }
    }

    setCustomPeriods(next)
  }

  const handleCustomEndChange = (idx: number, newEnd: string) => {
    if (!newEnd) return
    const next = [...customPeriods]
    const startM = timeToMinutes(next[idx].start)
    const newEndM = timeToMinutes(newEnd)
    const deltaM = newEndM - timeToMinutes(next[idx].end)

    if (newEndM <= startM) return

    next[idx] = {
      ...next[idx],
      end: newEnd
    }

    if (autoCascade && deltaM !== 0) {
      for (let i = idx + 1; i < next.length; i++) {
        const sM = timeToMinutes(next[i].start) + deltaM
        const eM = timeToMinutes(next[i].end) + deltaM
        next[i] = {
          ...next[i],
          start: minutesToTime(sM),
          end: minutesToTime(eM)
        }
      }
    }

    setCustomPeriods(next)
  }

  const handleShiftAllCustomPeriods = (minutesDelta: number) => {
    const next = customPeriods.map(p => ({
      ...p,
      start: minutesToTime(timeToMinutes(p.start) + minutesDelta),
      end: minutesToTime(timeToMinutes(p.end) + minutesDelta)
    }))
    setCustomPeriods(next)
  }

  const handleSaveDayDuration = async () => {
    if (!selectedDay) return

    if (scheduleMode === 'uniform') {
      if (isNaN(uniformDuration) || uniformDuration < 10 || uniformDuration > 180) {
        toast('授業時間は10分〜180分の間で設定してください', 'error')
        return
      }
      if (isNaN(uniformBreak) || uniformBreak < 0 || uniformBreak > 120) {
        toast('コマ間休憩は0分〜120分の間で設定してください', 'error')
        return
      }
      if (!uniformStartTime || !/^\d{2}:\d{2}$/.test(uniformStartTime)) {
        toast('開始時刻の形式（HH:mm）が正しくありません', 'error')
        return
      }
    }

    if (scheduleMode === 'custom') {
      for (let i = 0; i < customPeriods.length; i++) {
        const p = customPeriods[i]
        const sM = timeToMinutes(p.start)
        const eM = timeToMinutes(p.end)
        if (eM <= sM) {
          toast(`${p.num}限の終了時刻（${p.end}）は開始時刻（${p.start}）より後である必要があります`, 'error')
          return
        }
        if (i > 0) {
          const prev = customPeriods[i - 1]
          const prevEndM = timeToMinutes(prev.end)
          if (sM < prevEndM) {
            toast(`${prev.num}限の終了（${prev.end}）と${p.num}限の開始（${p.start}）が重複しています`, 'error')
            return
          }
        }
      }
    }

    try {
      setSaveSubmitting(true)
      if (scheduleMode === 'preset') {
        if (presetDuration === 50) {
          await deleteLesson(selectedDay, 0)
          toast(`${DAYS_OF_WEEK_JP[selectedDay]}を通常時程（50分）に設定しました`, 'success')
        } else {
          await saveLesson(selectedDay, 0, String(presetDuration))
          toast(`${DAYS_OF_WEEK_JP[selectedDay]}を${presetDuration}分時程に設定しました`, 'success')
        }
      } else if (scheduleMode === 'uniform') {
        const config = {
          type: 'uniform',
          duration: uniformDuration,
          breakMinutes: uniformBreak,
          lunchBreakMinutes: uniformLunchBreak,
          startTime: uniformStartTime
        }
        await saveLesson(selectedDay, 0, JSON.stringify(config))
        toast(`${DAYS_OF_WEEK_JP[selectedDay]}を特別時程（${uniformDuration}分）に設定しました`, 'success')
      } else if (scheduleMode === 'custom') {
        const config = {
          type: 'custom',
          periods: customPeriods
        }
        await saveLesson(selectedDay, 0, JSON.stringify(config))
        toast(`${DAYS_OF_WEEK_JP[selectedDay]}を特別時程（時限別カスタム）に設定しました`, 'success')
      }

      onClose()
      onSuccess?.()
    } catch (err: unknown) {
      console.error('Error saving schedule duration:', err)
      const msg = err instanceof Error ? err.message : '時程の保存に失敗しました'
      toast(msg, 'error')
    } finally {
      setSaveSubmitting(false)
    }
  }

  if (!selectedDay) return null

  return (
    <Dialog
      isOpen={selectedDay !== null}
      onClose={onClose}
      title={`${DAYS_OF_WEEK_JP[selectedDay]} の授業時間設定`}
      maxWidth="2xl"
    >
      <div className="space-y-4 pt-1">
        {/* モード切替タブ */}
        <div className="flex p-1 rounded-xl bg-secondary/50 border border-border gap-1">
          <button
            type="button"
            onClick={() => setScheduleMode('preset')}
            className={`flex-1 py-2 px-2.5 rounded-lg text-xs sm:text-sm font-bold transition-all flex items-center justify-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer ${
              scheduleMode === 'preset'
                ? 'bg-card text-foreground shadow-xs'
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
                ? 'bg-card text-foreground shadow-xs'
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
                ? 'bg-card text-foreground shadow-xs'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <ListTree className="size-4" />
            <span>手動</span>
          </button>
        </div>

        {/* 1. 規定プリセットモード */}
        {scheduleMode === 'preset' && (
          <PresetScheduleTab
            presetDuration={presetDuration}
            onSelectPreset={(dur, periods) => {
              setPresetDuration(dur)
              setCustomPeriods(periods)
            }}
          />
        )}

        {/* 2. 任意分数一括生成モード */}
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

        {/* 3. 時限別カスタム設定モード */}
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

        {/* ダイアログフッター */}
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
            className="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-sm font-bold transition-colors flex items-center justify-center gap-1.5 shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 cursor-pointer"
          >
            {saveSubmitting ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Save className="size-4" />
            )}
            <span>保存</span>
          </button>
        </div>
      </div>
    </Dialog>
  )
}
